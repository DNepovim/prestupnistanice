import { ENV_NAME } from 'astro:env/server'

import { emailSchema } from '@/utils/newsletter/emailSchema'
import { subscribeFromOrder } from '@/utils/newsletter/subscribe'
import { notionConfig } from '@/utils/notion/config'
import {
  describeError,
  NOTION_DEADLINE_MS,
  retryOnce,
  withDeadline,
} from '@/utils/notion/transport'
import { writeOrder } from '@/utils/order/notion/writeOrder'
import type { PlacedOrder } from '@/utils/order/orderSchema'

type SubmittedOrder = {
  placed: PlacedOrder
  isDuplicate: boolean
  notionUrl?: string
}

const NOTION_PAGE_URL = 'https://www.notion.so/'

const storeOrder = async (order: PlacedOrder): Promise<SubmittedOrder> => {
  if (notionConfig === undefined) {
    if (ENV_NAME === 'production') {
      console.error(
        `Order ${order.orderNumber} rejected: Notion is not configured in production`,
      )
      throw new Error('Notion is not configured')
    }
    console.info(
      `Order ${order.orderNumber} (Notion is not configured): ${String(order.summary.items.length)} items`,
    )
    return { placed: order, isDuplicate: false }
  }
  const config = notionConfig
  const receivedAt = new Date()
  try {
    const written = await withDeadline(
      retryOnce(() => writeOrder(config, order, receivedAt)),
      NOTION_DEADLINE_MS,
    )
    return {
      placed: { ...order, orderNumber: written.orderNumber, token: written.token },
      isDuplicate: written.isDuplicate,
      notionUrl: `${NOTION_PAGE_URL}${written.pageId.replaceAll('-', '')}`,
    }
  } catch (error) {
    console.error(
      `Notion order write failed for ${order.orderNumber}: ${describeError(error)}`,
    )
    throw error
  }
}

const registerNewsletterConsent = async (order: PlacedOrder) => {
  const email = emailSchema.safeParse(order.request.customer.email)
  if (!order.request.customer.newsletter || !email.success) {
    return
  }
  const result = await subscribeFromOrder(email.data)
  if (result.status === 'rejected' || result.status === 'unavailable') {
    console.error(
      `Newsletter subscription failed for order ${order.orderNumber}: ${
        result.status === 'rejected' ? `http ${String(result.httpStatus)}` : result.reason
      }`,
    )
  }
}

export const submitOrder = async (order: PlacedOrder): Promise<SubmittedOrder> => {
  const stored = await storeOrder(order)
  await registerNewsletterConsent(stored.placed)
  return stored
}

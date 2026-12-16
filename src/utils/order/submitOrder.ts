import { ENV_NAME } from 'astro:env/server'

import { reportFailure } from '@/utils/alert/reportFailure'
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
      reportFailure({
        area: 'order-store',
        code: 'not-configured',
        orderNumber: order.orderNumber,
        detail: 'Notion is not configured in production',
      })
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
    reportFailure({
      area: 'order-store',
      code: error instanceof Error ? error.name : 'unknown error',
      orderNumber: order.orderNumber,
      detail: describeError(error),
    })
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
    reportFailure({
      area: 'newsletter',
      code:
        result.status === 'rejected'
          ? `http ${String(result.httpStatus)}`
          : result.reason,
      orderNumber: order.orderNumber,
    })
  }
}

export const submitOrder = async (order: PlacedOrder): Promise<SubmittedOrder> => {
  const stored = await storeOrder(order)
  await registerNewsletterConsent(stored.placed)
  return stored
}

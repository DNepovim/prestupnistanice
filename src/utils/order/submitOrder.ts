import { ENV_NAME } from 'astro:env/server'

import { notionConfig } from '@/utils/notion/config'
import {
  describeError,
  NOTION_DEADLINE_MS,
  retryOnce,
  withDeadline,
} from '@/utils/notion/transport'
import { writeOrder } from '@/utils/order/notion/writeOrder'
import type { PlacedOrder } from '@/utils/order/orderSchema'

export const submitOrder = async (order: PlacedOrder): Promise<PlacedOrder> => {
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
    return order
  }
  const config = notionConfig
  const receivedAt = new Date()
  try {
    const written = await withDeadline(
      retryOnce(() => writeOrder(config, order, receivedAt)),
      NOTION_DEADLINE_MS,
    )
    return { ...order, orderNumber: written.orderNumber }
  } catch (error) {
    console.error(
      `Notion order write failed for ${order.orderNumber}: ${describeError(error)}`,
    )
    throw error
  }
}

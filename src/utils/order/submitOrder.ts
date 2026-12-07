import { notionConfig } from '@/utils/notion/config'
import { describeError, retryOnce } from '@/utils/notion/transport'
import { writeOrder } from '@/utils/order/notion/writeOrder'
import type { PlacedOrder } from '@/utils/order/orderSchema'

export const submitOrder = async (order: PlacedOrder): Promise<PlacedOrder> => {
  if (notionConfig === undefined) {
    console.info(`Order ${order.orderNumber} (Notion is not configured):`, order)
    return order
  }
  const config = notionConfig
  const receivedAt = new Date()
  try {
    const written = await retryOnce(() => writeOrder(config, order, receivedAt))
    return { ...order, orderNumber: written.orderNumber }
  } catch (error) {
    console.error(
      `Notion order write failed for ${order.orderNumber}: ${describeError(error)}`,
    )
    throw error
  }
}

import { queryDatabase } from '@/utils/notion/query'
import type { NotionConfig } from '@/utils/notion/transport'
import { ITEM_PROPERTIES, ORDER_PROPERTIES } from '@/utils/order/notion/properties'
import { buildOrderStatusView, type OrderStatusView } from '@/utils/order/orderStatusView'

export const readOrderViewByToken = async (
  { transport, ordersDatabaseId, itemsDatabaseId }: NotionConfig,
  token: string,
): Promise<OrderStatusView | undefined> => {
  const [order] = await queryDatabase(transport, ordersDatabaseId, {
    filter: { property: ORDER_PROPERTIES.token, rich_text: { equals: token } },
    limit: 1,
  })
  if (order === undefined) {
    return undefined
  }
  const items = await queryDatabase(transport, itemsDatabaseId, {
    filter: { property: ITEM_PROPERTIES.order, relation: { contains: order.id } },
  })
  return buildOrderStatusView(order, items)
}

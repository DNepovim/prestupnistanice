import { queryDatabase, readTitle } from '@/utils/notion/query'
import { richText } from '@/utils/notion/richText'
import type { NotionConfig } from '@/utils/notion/transport'
import {
  buildOrderBlocks,
  buildOrderProperties,
  splitBlocks,
} from '@/utils/order/notion/buildOrder'
import { ITEM_PROPERTIES, ORDER_PROPERTIES } from '@/utils/order/notion/properties'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import { fetchStockRows } from '@/utils/stock/fetchStock'

type CreatedPage = { id: string }

type OrderPage = {
  pageId: string
  orderNumber: string
}

type WrittenOrder = OrderPage & {
  isDuplicate: boolean
}

const isCreatedPage = (value: object): value is CreatedPage =>
  'id' in value && typeof value.id === 'string'

const sequence = <T>(tasks: readonly (() => Promise<T>)[]): Promise<T[]> =>
  tasks.reduce<Promise<T[]>>(
    async (done, task) => [...(await done), await task()],
    Promise.resolve([]),
  )

const findOrderByKey = async (
  { transport, ordersDatabaseId }: NotionConfig,
  key: string,
): Promise<OrderPage | undefined> => {
  const [page] = await queryDatabase(transport, ordersDatabaseId, {
    filter: { property: ORDER_PROPERTIES.key, rich_text: { equals: key } },
    limit: 1,
  })
  return page === undefined
    ? undefined
    : { pageId: page.id, orderNumber: readTitle(page, ORDER_PROPERTIES.number) }
}

const createPage = async (
  { transport }: NotionConfig,
  body: Record<string, unknown>,
): Promise<string> => {
  const page = await transport.request<object>({ path: 'pages', method: 'post', body })
  if (!isCreatedPage(page)) {
    throw new Error('Notion did not return a page id')
  }
  return page.id
}

const appendBlocks = async (
  { transport }: NotionConfig,
  pageId: string,
  chunks: readonly object[][],
) => {
  await sequence(
    chunks.map(
      (children) => () =>
        transport.request<object>({
          path: `blocks/${pageId}/children`,
          method: 'patch',
          body: { children },
        }),
    ),
  )
}

const createOrderPage = async (
  config: NotionConfig,
  order: PlacedOrder,
  receivedAt: Date,
): Promise<string> => {
  const [firstChunk = [], ...restChunks] = splitBlocks(
    buildOrderBlocks(order, receivedAt),
  )
  const pageId = await createPage(config, {
    parent: { database_id: config.ordersDatabaseId },
    properties: buildOrderProperties(order),
    children: firstChunk,
  })
  await appendBlocks(config, pageId, restChunks)
  return pageId
}

const getItemTitle = (orderNumber: string, title: string) => `${orderNumber} · ${title}`

const ensureItems = async (
  config: NotionConfig,
  order: PlacedOrder,
  orderNumber: string,
  orderPageId: string,
) => {
  const existing = await queryDatabase(config.transport, config.itemsDatabaseId, {
    filter: { property: ITEM_PROPERTIES.order, relation: { contains: orderPageId } },
  })
  const existingTitles = new Set(
    existing.map((page) => readTitle(page, ITEM_PROPERTIES.title)),
  )
  const missing = order.summary.items.filter(
    (item) => !existingTitles.has(getItemTitle(orderNumber, item.title)),
  )
  if (missing.length === 0) {
    return
  }
  const stockRows = await fetchStockRows(config)
  await sequence(
    missing.map((item) => async () => {
      const stockRow = stockRows.find((row) => row.slug === item.slug)
      if (stockRow === undefined) {
        console.warn(
          `Notion stock: book "${item.slug}" is missing in the stock database, item of order ${orderNumber} saved without relation`,
        )
      }
      await createPage(config, {
        parent: { database_id: config.itemsDatabaseId },
        properties: {
          [ITEM_PROPERTIES.title]: {
            title: richText(getItemTitle(orderNumber, item.title)),
          },
          [ITEM_PROPERTIES.order]: { relation: [{ id: orderPageId }] },
          ...(stockRow === undefined
            ? {}
            : { [ITEM_PROPERTIES.book]: { relation: [{ id: stockRow.pageId }] } }),
          [ITEM_PROPERTIES.count]: { number: item.count },
          [ITEM_PROPERTIES.unitPrice]: { number: item.unitPrice },
        },
      })
    }),
  )
}

export const writeOrder = async (
  config: NotionConfig,
  order: PlacedOrder,
  receivedAt: Date,
): Promise<WrittenOrder> => {
  const existing = await findOrderByKey(config, order.request.idempotencyKey)
  const page: OrderPage = existing ?? {
    pageId: await createOrderPage(config, order, receivedAt),
    orderNumber: order.orderNumber,
  }
  await ensureItems(config, order, page.orderNumber, page.pageId)
  return { ...page, isDuplicate: existing !== undefined }
}

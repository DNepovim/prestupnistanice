import { z } from 'astro/zod'

import { queryDatabase, readRichText, readTitle } from '@/utils/notion/query'
import { richText } from '@/utils/notion/richText'
import type { NotionConfig } from '@/utils/notion/transport'
import {
  buildOrderBlocks,
  buildOrderProperties,
  splitBlocks,
} from '@/utils/order/notion/buildOrder'
import { ITEM_PROPERTIES, ORDER_PROPERTIES } from '@/utils/order/notion/properties'
import { createOrderNumber } from '@/utils/order/orderNumber'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import { createOrderToken } from '@/utils/order/orderToken'
import { fetchStockRows } from '@/utils/stock/fetchStock'

const MAX_FIRST_CHUNK = 100
const MAX_NUMBER_ATTEMPTS = 3

type CreatedPage = { id: string }

type OrderPage = {
  pageId: string
  orderNumber: string
  token: string | undefined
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

const emptyToUndefined = (value: string) => (value === '' ? undefined : value)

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
    : {
        pageId: page.id,
        orderNumber: readTitle(page, ORDER_PROPERTIES.number),
        token: emptyToUndefined(readRichText(page, ORDER_PROPERTIES.token)),
      }
}

const isOrderNumberTaken = async (
  { transport, ordersDatabaseId }: NotionConfig,
  orderNumber: string,
) => {
  const taken = await queryDatabase(transport, ordersDatabaseId, {
    filter: { property: ORDER_PROPERTIES.number, title: { equals: orderNumber } },
    limit: 1,
  })
  return taken.length > 0
}

const reserveOrderNumber = async (
  config: NotionConfig,
  order: PlacedOrder,
  attempt = 1,
): Promise<PlacedOrder> => {
  if (!(await isOrderNumberTaken(config, order.orderNumber))) {
    return order
  }
  if (attempt >= MAX_NUMBER_ATTEMPTS) {
    throw new Error('Could not find a free order number')
  }
  return reserveOrderNumber(
    config,
    { ...order, orderNumber: createOrderNumber() },
    attempt + 1,
  )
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

const childrenListSchema = z.object({
  results: z.array(z.unknown()),
  has_more: z.boolean(),
  next_cursor: z.string().nullable(),
})

const countChildren = async (
  transport: NotionConfig['transport'],
  pageId: string,
  cursor?: string,
): Promise<number> => {
  const raw = await transport.request<object>({
    path: `blocks/${pageId}/children`,
    method: 'get',
    query: { page_size: 100, ...(cursor === undefined ? {} : { start_cursor: cursor }) },
  })
  const list = childrenListSchema.parse(raw)
  return list.has_more && list.next_cursor !== null
    ? list.results.length + (await countChildren(transport, pageId, list.next_cursor))
    : list.results.length
}

const repairBody = async (
  config: NotionConfig,
  pageId: string,
  order: PlacedOrder,
  receivedAt: Date,
) => {
  const blocks = buildOrderBlocks(order, receivedAt)
  if (blocks.length <= MAX_FIRST_CHUNK) {
    return
  }
  const present = await countChildren(config.transport, pageId)
  if (present < blocks.length) {
    await appendBlocks(config, pageId, splitBlocks(blocks.slice(present)))
  }
}

const createOrderPage = async (
  config: NotionConfig,
  order: PlacedOrder,
  receivedAt: Date,
  token: string,
): Promise<string> => {
  const [firstChunk = [], ...restChunks] = splitBlocks(
    buildOrderBlocks(order, receivedAt),
  )
  const pageId = await createPage(config, {
    parent: { database_id: config.ordersDatabaseId },
    properties: buildOrderProperties(order, token),
    children: firstChunk,
  })
  await appendBlocks(config, pageId, restChunks)
  return pageId
}

const createNewOrder = async (
  config: NotionConfig,
  order: PlacedOrder,
  receivedAt: Date,
): Promise<OrderPage> => {
  const token = createOrderToken()
  return {
    pageId: await createOrderPage(config, order, receivedAt, token),
    orderNumber: order.orderNumber,
    token,
  }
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
  if (existing !== undefined) {
    await repairBody(
      config,
      existing.pageId,
      { ...order, orderNumber: existing.orderNumber },
      receivedAt,
    )
  }
  const page: OrderPage =
    existing ??
    (await createNewOrder(config, await reserveOrderNumber(config, order), receivedAt))
  await ensureItems(config, order, page.orderNumber, page.pageId)
  return { ...page, isDuplicate: existing !== undefined }
}

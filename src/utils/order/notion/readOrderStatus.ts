import { APIErrorCode, APIResponseError } from '@notionhq/client'
import { z } from 'astro/zod'

import { readRichText, readTitle } from '@/utils/notion/query'
import { richText } from '@/utils/notion/richText'
import type { NotionConfig } from '@/utils/notion/transport'
import { ORDER_PROPERTIES } from '@/utils/order/notion/properties'
import type { StatusOrder } from '@/utils/order/processStatusWebhook'

const pageSchema = z.object({
  id: z.string(),
  parent: z.object({ database_id: z.string().optional() }),
  properties: z.record(z.string(), z.unknown()),
})

const statusSchema = z.object({
  status: z.object({ name: z.string() }).nullable(),
})

const selectSchema = z.object({
  select: z.object({ name: z.string() }).nullable(),
})

const emailPropertySchema = z.object({ email: z.string().nullable() })

const normalizeId = (id: string) => id.replaceAll('-', '')

const isNotFound = (error: unknown) =>
  error instanceof APIResponseError && error.code === APIErrorCode.ObjectNotFound

export const readOrderStatus = async (
  { transport, ordersDatabaseId }: NotionConfig,
  pageId: string,
): Promise<StatusOrder | undefined> => {
  const raw = await transport
    .request<object>({ path: `pages/${pageId}`, method: 'get' })
    .catch((error: unknown) => {
      if (isNotFound(error)) {
        return undefined
      }
      throw error
    })
  if (raw === undefined) {
    return undefined
  }
  const page = pageSchema.parse(raw)
  if (
    page.parent.database_id === undefined ||
    normalizeId(page.parent.database_id) !== normalizeId(ordersDatabaseId)
  ) {
    return undefined
  }
  return {
    pageId: page.id,
    orderNumber: readTitle(page, ORDER_PROPERTIES.number),
    email:
      emailPropertySchema.safeParse(page.properties[ORDER_PROPERTIES.email]).data
        ?.email ?? '',
    status:
      statusSchema.safeParse(page.properties[ORDER_PROPERTIES.status]).data?.status
        ?.name ?? '',
    notifiedStatus: readRichText(page, ORDER_PROPERTIES.notifiedStatus),
    delivery:
      selectSchema.safeParse(page.properties[ORDER_PROPERTIES.delivery]).data?.select
        ?.name ?? '',
    handover: readRichText(page, ORDER_PROPERTIES.handover),
    token: readRichText(page, ORDER_PROPERTIES.token),
  }
}

export const writeNotifiedStatus = async (
  { transport }: NotionConfig,
  pageId: string,
  status: string,
) => {
  await transport.request<object>({
    path: `pages/${pageId}`,
    method: 'patch',
    body: {
      properties: { [ORDER_PROPERTIES.notifiedStatus]: { rich_text: richText(status) } },
    },
  })
}

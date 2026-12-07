import { z } from 'astro/zod'

import type { NotionTransport } from '@/utils/notion/transport'

const PAGE_SIZE = 100

const queryResponseSchema = z.object({
  results: z.array(
    z.object({
      id: z.string(),
      properties: z.record(z.string(), z.unknown()),
    }),
  ),
  has_more: z.boolean(),
  next_cursor: z.string().nullable(),
})

type NotionPage = z.infer<typeof queryResponseSchema>['results'][number]

type QueryOptions = {
  filter?: Record<string, unknown>
  limit?: number
}

const queryPage = async (
  transport: NotionTransport,
  databaseId: string,
  options: QueryOptions,
  cursor: string | undefined,
) => {
  const raw = await transport.request<object>({
    path: `databases/${databaseId}/query`,
    method: 'post',
    body: {
      page_size: Math.min(options.limit ?? PAGE_SIZE, PAGE_SIZE),
      ...(options.filter === undefined ? {} : { filter: options.filter }),
      ...(cursor === undefined ? {} : { start_cursor: cursor }),
    },
  })
  return queryResponseSchema.parse(raw)
}

export const queryDatabase = async (
  transport: NotionTransport,
  databaseId: string,
  options: QueryOptions = {},
  cursor?: string,
): Promise<NotionPage[]> => {
  const page = await queryPage(transport, databaseId, options, cursor)
  if (!page.has_more || page.next_cursor === null || options.limit !== undefined) {
    return page.results
  }
  return [
    ...page.results,
    ...(await queryDatabase(transport, databaseId, options, page.next_cursor)),
  ]
}

const richTextSchema = z.object({
  rich_text: z.array(z.object({ plain_text: z.string() })),
})

const titleSchema = z.object({
  title: z.array(z.object({ plain_text: z.string() })),
})

const formulaNumberSchema = z.object({
  formula: z.object({ type: z.literal('number'), number: z.number().nullable() }),
})

const formulaStringSchema = z.object({
  formula: z.object({ type: z.literal('string'), string: z.string().nullable() }),
})

export const readRichText = (page: NotionPage, name: string) => {
  const parsed = richTextSchema.safeParse(page.properties[name])
  return parsed.success
    ? parsed.data.rich_text.map((part) => part.plain_text).join('')
    : ''
}

export const readTitle = (page: NotionPage, name: string) => {
  const parsed = titleSchema.safeParse(page.properties[name])
  return parsed.success ? parsed.data.title.map((part) => part.plain_text).join('') : ''
}

export const readFormulaNumber = (page: NotionPage, name: string) => {
  const parsed = formulaNumberSchema.safeParse(page.properties[name])
  return parsed.success ? parsed.data.formula.number : null
}

export const readFormulaString = (page: NotionPage, name: string) => {
  const parsed = formulaStringSchema.safeParse(page.properties[name])
  return parsed.success ? parsed.data.formula.string : null
}

import {
  queryDatabase,
  readFormulaNumber,
  readFormulaString,
  readRichText,
} from '@/utils/notion/query'
import type { NotionConfig } from '@/utils/notion/transport'
import { AVAILABILITY_LABELS, STOCK_PROPERTIES } from '@/utils/order/notion/properties'
import { getAvailability, type StockLevel, type StockMap } from '@/utils/stock/types'

type StockRow = StockLevel & {
  slug: string
  pageId: string
}

const isAvailabilityLabel = (value: string): value is keyof typeof AVAILABILITY_LABELS =>
  Object.hasOwn(AVAILABILITY_LABELS, value)

export const fetchStockRows = async ({
  transport,
  stockDatabaseId,
}: Pick<NotionConfig, 'transport' | 'stockDatabaseId'>): Promise<StockRow[]> => {
  const pages = await queryDatabase(transport, stockDatabaseId)
  return pages.flatMap((page) => {
    const slug = readRichText(page, STOCK_PROPERTIES.slug).trim()
    const inStock = readFormulaNumber(page, STOCK_PROPERTIES.inStock)
    if (slug === '' || inStock === null) {
      return []
    }
    const label = readFormulaString(page, STOCK_PROPERTIES.availability)?.trim() ?? ''
    return [
      {
        slug,
        pageId: page.id,
        skladem: inStock,
        dostupnost: isAvailabilityLabel(label)
          ? AVAILABILITY_LABELS[label]
          : getAvailability(inStock),
      },
    ]
  })
}

export const toStockMap = (rows: readonly StockRow[]): StockMap =>
  Object.fromEntries(
    rows.map(({ slug, skladem, dostupnost }) => [slug, { skladem, dostupnost }]),
  )

import { pluralize } from '@/utils/pluralize'
import type { StockMap } from '@/utils/stock/types'

type OrderedLine = {
  slug: string
  title: string
  count: number
}

const PIECES = ['kus', 'kusy', 'kusů'] as const

export const findShortage = (
  lines: readonly OrderedLine[],
  stock: StockMap,
): string | undefined => {
  const short = lines.find((line) => {
    const level = stock[line.slug]
    return level !== undefined && line.count > Math.max(level.skladem, 0)
  })
  const level = short === undefined ? undefined : stock[short.slug]
  if (short === undefined || level === undefined) {
    return undefined
  }
  return level.skladem <= 0
    ? `Kniha „${short.title}“ je bohužel vyprodaná. Odeberte ji prosím z košíku.`
    : `Knihy „${short.title}“ máme skladem už jen ${pluralize(level.skladem, PIECES)}. Upravte prosím počet v košíku.`
}

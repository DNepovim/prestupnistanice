import { getImage } from 'astro:assets'
import { getCollection } from 'astro:content'

import { FALLBACK_COLOR_FIRST, FALLBACK_COLOR_SECOND } from '@/consts'
import { CATEGORIES, type CategoryKey } from '@/routes'
import { getColorScale } from '@/utils/geColorScale'

const MAX_STRIPS = 5
const COVER_WIDTH = 160

type CategoryStrip = {
  slug: string
  title: string
  cover: string
  from: string
  to: string
}

type CategoryNavEntry = {
  count: number
  strips: CategoryStrip[]
  style: string
}

const byNewest = (
  a: { data: { date: number; order: number } },
  b: { data: { date: number; order: number } },
) => b.data.date - a.data.date || b.data.order - a.data.order

export const getCategoryNav = async (): Promise<
  Record<CategoryKey, CategoryNavEntry>
> => {
  const books = (await getCollection('book')).toSorted(byNewest)

  const entries = await Promise.all(
    (Object.keys(CATEGORIES) as CategoryKey[]).map(async (key) => {
      const own = books.filter((book) => key === 'all' || book.data.category === key)
      const scale = getColorScale(own[0]?.data.color ?? FALLBACK_COLOR_FIRST, 'cat', true)
      const strips = await Promise.all(
        own
          .slice(0, MAX_STRIPS)
          .toReversed()
          .map(async ({ data }) => ({
            slug: data.slug,
            title: data.title,
            cover: (
              await getImage({ src: data.cover, width: COVER_WIDTH, format: 'webp' })
            ).src,
            from: data.color ?? FALLBACK_COLOR_FIRST,
            to: data.bgColor ?? FALLBACK_COLOR_SECOND,
          })),
      )
      return [
        key,
        {
          count: own.length,
          strips,
          style: `--cat-50:${scale['cat-50'] ?? FALLBACK_COLOR_SECOND};--cat-500:${scale['cat-500'] ?? FALLBACK_COLOR_FIRST}`,
        },
      ] as const
    }),
  )

  return Object.fromEntries(entries) as Record<CategoryKey, CategoryNavEntry>
}

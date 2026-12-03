import { getCollection } from 'astro:content'

export const NEWS_PAGE_SIZE = 12

export const getSortedNews = async () =>
  (await getCollection('news')).toSorted(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  )

export const getNewsPageCount = async () =>
  Math.max(1, Math.ceil((await getSortedNews()).length / NEWS_PAGE_SIZE))

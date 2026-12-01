import type { ImageMetadata } from 'astro'
import { getEntry, type CollectionEntry } from 'astro:content'

const HOME_BAR_LIMIT = 3

export type HomeBarEventItem = {
  kind: 'event'
  slug: string
  title: string
  date: Date
  time?: string
  place: string
  book?: CollectionEntry<'book'>['data']
}

export type HomeBarNewsItem = {
  kind: 'news'
  slug: string
  title: string
  date: Date
  text: string
  image?: ImageMetadata
  imageAlt?: string
}

export type HomeBarItem = HomeBarEventItem | HomeBarNewsItem

const toEventItem = async ({ data }: CollectionEntry<'event'>): Promise<HomeBarItem> => {
  const book = data.book ? await getEntry(data.book) : undefined
  return {
    kind: 'event',
    slug: data.slug,
    title: data.title,
    date: data.date,
    time: data.time,
    place: data.place,
    book: book?.data,
  }
}

const toNewsItem = ({ data, body }: CollectionEntry<'news'>): HomeBarItem => ({
  kind: 'news',
  slug: data.slug,
  title: data.title,
  date: data.date,
  text: body ?? '',
  image: data.image,
  imageAlt: data.imageAlt,
})

export const getHomeBarItems = async (
  upcomingEvents: CollectionEntry<'event'>[],
  news: CollectionEntry<'news'>[],
): Promise<HomeBarItem[]> => {
  const events = await Promise.all(
    upcomingEvents
      .toSorted((a, b) => a.data.date.getTime() - b.data.date.getTime())
      .map(toEventItem),
  )
  const latestNews = news
    .toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .map(toNewsItem)
  return [...events, ...latestNews].slice(0, HOME_BAR_LIMIT)
}

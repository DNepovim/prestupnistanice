import { getEntry, type CollectionEntry } from 'astro:content'

export type HomeBarItem = {
  kind: 'event'
  title: string
  date: Date
  time?: string
  place: string
  book?: CollectionEntry<'book'>['data']
}

export const getHomeBarItems = (
  events: CollectionEntry<'event'>[],
): Promise<HomeBarItem[]> =>
  Promise.all(
    events.map(async ({ data }) => {
      const book = data.book ? await getEntry(data.book) : undefined
      return {
        kind: 'event' as const,
        title: data.title,
        date: data.date,
        time: data.time,
        place: data.place,
        book: book?.data,
      }
    }),
  )

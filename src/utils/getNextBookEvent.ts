import { getCollection, type CollectionEntry } from 'astro:content'

import { splitEventsByTime } from '@/utils/splitEventsByTime'

type BookEvent = CollectionEntry<'event'>

const loadNextEventByBook = async () => {
  const { upcoming } = splitEventsByTime(await getCollection('event'))
  return upcoming.reduce((byBook, event) => {
    const bookId = event.data.book?.id
    return bookId && !byBook.has(bookId) ? byBook.set(bookId, event) : byBook
  }, new Map<string, BookEvent>())
}

const buildTimeNextEventByBook = import.meta.env.PROD ? loadNextEventByBook() : undefined

export const getNextBookEvent = async (bookId: string) =>
  (await (buildTimeNextEventByBook ?? loadNextEventByBook())).get(bookId)

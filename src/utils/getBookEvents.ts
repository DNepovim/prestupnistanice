import { getCollection } from 'astro:content'

import { splitEventsByTime } from '@/utils/splitEventsByTime'

export const getBookEvents = async (bookId: string) =>
  splitEventsByTime(await getCollection('event', ({ data }) => data.book?.id === bookId))

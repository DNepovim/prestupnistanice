import type { CollectionEntry } from 'astro:content'

import { isPastEvent } from '@/utils/eventDate'

const getTime = ({ data }: CollectionEntry<'event'>) => data.date.getTime()

export const splitEventsByTime = (
  events: CollectionEntry<'event'>[],
  now = new Date(),
) => ({
  upcoming: events
    .filter(({ data }) => !isPastEvent(data.date, now))
    .toSorted((a, b) => getTime(a) - getTime(b)),
  past: events
    .filter(({ data }) => isPastEvent(data.date, now))
    .toSorted((a, b) => getTime(b) - getTime(a)),
})

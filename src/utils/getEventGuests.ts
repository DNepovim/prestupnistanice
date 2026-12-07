import { getEntry, type CollectionEntry } from 'astro:content'
import { isDefined } from 'narrowland'

export type EventGuestRole = 'eventAuthor' | 'guest'

export type EventGuest = {
  slug: string
  name: string
  gender: 'male' | 'female'
  role: EventGuestRole
}

export const getEventGuests = async (
  event: CollectionEntry<'event'>['data'],
): Promise<EventGuest[]> => {
  const { book } = event
  const bookEntry = book ? await getEntry(book) : undefined
  const bookAuthorIds = (bookEntry?.data.authors ?? []).map(({ slug }) => slug.id)
  const entries = await Promise.all(
    (event.authors ?? []).map((author) => getEntry(author)),
  )

  return entries.filter(isDefined).map(({ id, data }) => ({
    slug: data.slug,
    name: data.name ?? `${data.firstname} ${data.surname}`,
    gender: data.gender,
    role: bookAuthorIds.includes(id) ? 'eventAuthor' : 'guest',
  }))
}

export const getEventGuestsLabel = (guests: EventGuest[]) => {
  const [first] = guests
  const isPlural = guests.length > 1
  if (first && guests.every(({ role }) => role === 'eventAuthor')) {
    return isPlural ? 'Autoři' : first.gender === 'female' ? 'Autorka' : 'Autor'
  }
  return isPlural ? 'Hosté' : 'Host'
}

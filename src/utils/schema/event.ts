import type { CollectionEntry } from 'astro:content'

import { routes } from '@/routes'
import { isPastEvent } from '@/utils/eventDate'
import { getEventExcerpt } from '@/utils/getEventExcerpt'
import { compact } from '@/utils/schema/compact'
import { getOrganizationRef } from '@/utils/schema/organization'
import { getPersonRef } from '@/utils/schema/person'
import { getStartDate } from '@/utils/schema/startDate'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl } from '@/utils/schema/url'
import { splitEventPlace } from '@/utils/splitEventPlace'

type EventData = CollectionEntry<'event'>['data']

type EventInput = {
  site: URL
  event: EventData
  body?: string
  imageUrls: readonly string[]
  performers: readonly { slug: string; name: string }[]
  now?: Date
}

const OFFLINE_MODE = 'https://schema.org/OfflineEventAttendanceMode'
const SCHEDULED = 'https://schema.org/EventScheduled'

const getAddress = (address: string) => {
  const parts = address.split(/,\s*/).filter((part) => part !== '')
  const locality = parts.length > 1 ? parts.at(-1) : undefined
  return {
    '@type': 'PostalAddress',
    streetAddress: parts.length > 1 ? parts.slice(0, -1).join(', ') : address,
    addressLocality: locality,
  }
}

export const getEvent = ({
  site,
  event,
  body,
  imageUrls,
  performers,
  now = new Date(),
}: EventInput): JsonLdNode => {
  const place = splitEventPlace(event.place)
  const url = toAbsoluteUrl(site, routes.events.detail(event.slug))
  return compact({
    '@type': 'Event',
    '@id': `${url}#event`,
    url,
    name: event.title,
    startDate: getStartDate(event.date, event.time),
    eventStatus: isPastEvent(event.date, now) ? undefined : SCHEDULED,
    eventAttendanceMode: OFFLINE_MODE,
    location: {
      '@type': 'Place',
      name: place.name,
      address: place.address === '' ? undefined : getAddress(place.address),
    },
    description: getEventExcerpt(body, event.description),
    image: [...imageUrls],
    organizer: getOrganizationRef(site),
    performer: performers.map((performer) => getPersonRef(site, performer)),
    inLanguage: 'cs',
  })
}

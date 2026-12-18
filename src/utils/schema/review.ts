import type { CollectionEntry } from 'astro:content'

import { compact } from '@/utils/schema/compact'
import type { JsonLdNode } from '@/utils/schema/types'
import { toIsoDate } from '@/utils/schema/url'

type ReviewData = CollectionEntry<'review'>['data']

const BEST_RATING = 5
const WORST_RATING = 1

const getRating = (data: ReviewData) =>
  data.type === 'pdf' || data.rating === undefined
    ? undefined
    : {
        '@type': 'Rating',
        ratingValue: data.rating,
        bestRating: BEST_RATING,
        worstRating: WORST_RATING,
      }

const getBody = (data: ReviewData, body: string | undefined) => {
  const bodies = {
    text: body?.trim(),
    link: data.type === 'link' ? (data.excerpt ?? data.description) : undefined,
    pdf: data.type === 'pdf' ? data.quote : undefined,
  } as const satisfies Record<ReviewData['type'], string | undefined>
  return bodies[data.type]
}

const getPublisherName = (data: ReviewData) =>
  data.type === 'text' ? undefined : data.siteName

const getName = (data: ReviewData) => (data.type === 'text' ? undefined : data.title)

export const getReview = ({
  data,
  body,
}: Pick<CollectionEntry<'review'>, 'data' | 'body'>): JsonLdNode | undefined => {
  const { reviewer } = data
  if (reviewer === undefined || reviewer.trim() === '') {
    return undefined
  }
  const publisherName = getPublisherName(data)
  return compact({
    '@type': 'Review',
    name: getName(data),
    url: data.url,
    author: { '@type': 'Person', name: reviewer.trim() },
    datePublished: data.date ? toIsoDate(data.date) : undefined,
    reviewBody: getBody(data, body),
    reviewRating: getRating(data),
    publisher: publisherName
      ? { '@type': 'Organization', name: publisherName }
      : undefined,
  })
}

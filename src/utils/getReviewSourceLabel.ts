import type { CollectionEntry } from 'astro:content'

type ReviewData = CollectionEntry<'review'>['data']

const FALLBACK_LABELS = {
  kosmas: 'Kosmas',
  databazeknih: 'Databáze knih',
  press: 'Tisk',
  web: 'Web',
} as const satisfies Record<NonNullable<ReviewData['source']>, string>

export const getHost = (url: string) => new URL(url).host.replace(/^www\./, '')

export const getReviewSourceLabel = (data: ReviewData) => {
  if (!data.source) {
    return undefined
  }
  if (data.source === 'press' && data.type !== 'text' && data.siteName) {
    return data.siteName
  }
  return data.url ? getHost(data.url) : FALLBACK_LABELS[data.source]
}

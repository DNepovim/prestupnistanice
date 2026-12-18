import type { CollectionEntry } from 'astro:content'

import { routes } from '@/routes'
import { compact } from '@/utils/schema/compact'
import { getOrganizationRef } from '@/utils/schema/organization'
import { getPersonRef } from '@/utils/schema/person'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl, toIsoDate } from '@/utils/schema/url'

type NewsData = CollectionEntry<'news'>['data']

type NewsArticleInput = {
  site: URL
  news: NewsData
  imageUrl?: string
  authors: readonly { slug: string; name: string }[]
}

export const getNewsArticle = ({
  site,
  news,
  imageUrl,
  authors,
}: NewsArticleInput): JsonLdNode => {
  const url = toAbsoluteUrl(site, routes.news.detail(news.slug))
  return compact({
    '@type': 'NewsArticle',
    '@id': `${url}#article`,
    url,
    mainEntityOfPage: url,
    headline: news.title,
    datePublished: toIsoDate(news.date),
    image: imageUrl,
    author:
      authors.length > 0
        ? authors.map((a) => getPersonRef(site, a))
        : getOrganizationRef(site),
    publisher: getOrganizationRef(site),
    inLanguage: 'cs',
  })
}

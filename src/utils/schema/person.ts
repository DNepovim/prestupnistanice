import type { CollectionEntry } from 'astro:content'

import { routes } from '@/routes'
import { compact } from '@/utils/schema/compact'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl, toIsoDate } from '@/utils/schema/url'

type AuthorData = CollectionEntry<'author'>['data']

type PersonRefInput = {
  slug: string
  name: string
}

type PersonInput = {
  site: URL
  author: AuthorData
  imageUrl?: string
}

export const getAuthorName = (author: AuthorData) =>
  author.name ?? `${author.firstname} ${author.surname}`

export const getPersonRef = (site: URL, { slug, name }: PersonRefInput): JsonLdNode => ({
  '@type': 'Person',
  '@id': `${toAbsoluteUrl(site, routes.authors.detail(slug))}#person`,
  name,
  url: toAbsoluteUrl(site, routes.authors.detail(slug)),
})

export const getPerson = ({ site, author, imageUrl }: PersonInput): JsonLdNode =>
  compact({
    ...getPersonRef(site, { slug: author.slug, name: getAuthorName(author) }),
    image: imageUrl,
    birthDate: author.birthDate ? toIsoDate(author.birthDate) : undefined,
    deathDate: author.deathDate ? toIsoDate(author.deathDate) : undefined,
    sameAs: author.sameAs,
  })

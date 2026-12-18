import type { CollectionEntry } from 'astro:content'

import { PUBLISHER } from '@/consts'
import { routes } from '@/routes'
import { compact } from '@/utils/schema/compact'
import { getOrganizationRef } from '@/utils/schema/organization'
import { getPersonRef } from '@/utils/schema/person'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl } from '@/utils/schema/url'
import type { StockLevel } from '@/utils/stock/types'

type BookData = CollectionEntry<'book'>['data']
type BookRole = BookData['authors'][number]['role'][number]
type ContributorProperty = 'author' | 'translator' | 'illustrator' | 'editor'

type BookContributor = {
  slug: string
  name: string
  roles: readonly BookRole[]
}

type BookInput = {
  site: URL
  book: BookData
  contributors: readonly BookContributor[]
  reviews: readonly JsonLdNode[]
  imageUrl?: string
  availability?: StockLevel['dostupnost']
}

const MIN_PUBLICATION_YEAR = 1000

const CONTRIBUTOR_PROPERTIES = {
  author: 'author',
  translate: 'translator',
  illustration: 'illustrator',
  editor: 'editor',
  supereditor: 'editor',
  cover: undefined,
  typesetting: undefined,
  reviewer: undefined,
  corrector: undefined,
  consultation: undefined,
} as const satisfies Record<BookRole, ContributorProperty | undefined>

const ITEM_AVAILABILITY = {
  available: 'https://schema.org/InStock',
  low: 'https://schema.org/LimitedAvailability',
  soldOut: 'https://schema.org/OutOfStock',
} as const satisfies Record<StockLevel['dostupnost'], string>

const PRE_ORDER = 'https://schema.org/PreOrder'

const getAvailability = (book: BookData, level: StockLevel['dostupnost'] | undefined) => {
  if (book.isUpcoming === true) {
    return PRE_ORDER
  }
  return level === undefined ? undefined : ITEM_AVAILABILITY[level]
}

export const getBook = ({
  site,
  book,
  contributors,
  reviews,
  imageUrl,
  availability,
}: BookInput): JsonLdNode => {
  const url = toAbsoluteUrl(site, routes.books.detail(book.slug))
  const people = (property: ContributorProperty) =>
    contributors
      .filter(({ roles }) =>
        roles.some((role) => CONTRIBUTOR_PROPERTIES[role] === property),
      )
      .map((contributor) => getPersonRef(site, contributor))
  const isPublished = book.isUpcoming !== true && book.date >= MIN_PUBLICATION_YEAR
  return compact({
    '@type': 'Book',
    '@id': `${url}#book`,
    url,
    name: book.title,
    description: book.claim,
    author: people('author'),
    translator: people('translator'),
    illustrator: people('illustrator'),
    editor: people('editor'),
    publisher: {
      ...getOrganizationRef(site),
      '@type': 'Organization',
      name: PUBLISHER.name,
    },
    datePublished: isPublished ? String(book.date) : undefined,
    inLanguage: 'cs',
    image: imageUrl,
    isbn: book.isbn,
    numberOfPages: book.pagesCount,
    review: [...reviews],
    offers:
      book.price === undefined
        ? undefined
        : {
            '@type': 'Offer',
            url,
            price: book.price,
            priceCurrency: 'CZK',
            availability: getAvailability(book, availability),
          },
  })
}

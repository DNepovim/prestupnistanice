import type { ImageMetadata } from 'astro'
import { getEntry, type CollectionEntry } from 'astro:content'
import { isDefined } from 'narrowland'

import { FALLBACK_COLOR_FIRST, FALLBACK_COLOR_SECOND, TIME_ZONE } from '@/consts'
import { CATEGORIES, routes, type CategoryKey } from '@/routes'
import { getEventDateParts } from '@/utils/eventDate'
import { getAuthorIndex } from '@/utils/getAuthorIndex'
import { getEventColors } from '@/utils/getEventColors'
import { getImageColors } from '@/utils/getImageColors'
import { aboutText } from '@/utils/locale/aboutText'
import type { Lang } from '@/utils/locale/lang'
import { OG_DEFAULT_KEY, OG_HOME_KEY } from '@/utils/og/constants'
import type { OgCard, OgVisual } from '@/utils/og/types'
import { pluralize } from '@/utils/pluralize'
import { splitEventPlace } from '@/utils/splitEventPlace'
import { tp } from '@/utils/tp'
import { uppercaseFirstLetter } from '@/utils/uppercaseFirstLetter'

type Gender = CollectionEntry<'author'>['data']['gender']
type BookData = CollectionEntry<'book'>['data']

const BRAND = 'Přestupní stanice'
const BRAND_INITIALS = 'PS'
const OVERVIEW_KICKER = 'Přehled'
const MAX_MOSAIC_ITEMS = 5
const SPREAD_MAX_RATIO = 1.3
const SEPARATOR = ' · '

const HOME_CLAIM = 'Soustředíme se na kvalitní nekomerční tituly.'
const HOME_TITLE = 'Rodinné knižní nakladatelství'

const BORN_LABELS = {
  male: 'Narozen',
  female: 'Narozena',
} as const satisfies Record<Gender, string>

export const CATEGORY_KEYS = [
  'forKids',
  'philosophy',
  'novel',
  'poetry',
] as const satisfies readonly CategoryKey[]

const BOOK_PLURALS = ['kniha', 'knihy', 'knih'] as const
const AUTHOR_PLURALS = ['autor', 'autoři', 'autorů'] as const
const EVENT_PLURALS = ['událost', 'události', 'událostí'] as const
const NEWS_PLURALS = ['novinka', 'novinky', 'novinek'] as const

const DEFAULT_COLORS = {
  firstColor: FALLBACK_COLOR_FIRST,
  secondColor: FALLBACK_COLOR_SECOND,
}

const joinParts = (parts: (string | undefined)[], separator: string) =>
  parts.filter((part) => part !== undefined && part !== '').join(separator)

const getInitial = (text: string) => text.charAt(0).toLocaleUpperCase('cs')

const getImageVisual = (image: ImageMetadata): OgVisual =>
  image.width / image.height < SPREAD_MAX_RATIO
    ? { kind: 'spread', image }
    : { kind: 'fill', image }

const formatDate = (date: Date) =>
  date.toLocaleDateString('cs-CZ', { timeZone: TIME_ZONE })

const getAuthorName = ({ firstname, surname }: CollectionEntry<'author'>['data']) =>
  `${firstname} ${surname}`

const getRefNames = async (
  references: { id: string; collection: 'author' }[] | undefined,
) =>
  (await Promise.all((references ?? []).map(async ({ id }) => getEntry('author', id))))
    .filter(isDefined)
    .map(({ data }) => getAuthorName(data))

const getMainAuthorNames = async (data: BookData) => [
  ...new Set(
    (
      await Promise.all(
        data.authors
          .filter(({ isMain }) => isMain === true)
          .map(async ({ slug }) => getEntry('author', slug.id)),
      )
    )
      .filter(isDefined)
      .map(({ data: author }) => getAuthorName(author)),
  ),
]

const getCategoryLabel = (category: BookData['category']) =>
  uppercaseFirstLetter(CATEGORIES[category].name)

const getBookKicker = (data: BookData) =>
  data.isUpcoming === true
    ? joinParts(['Připravujeme', uppercaseFirstLetter(data.releaseNote ?? '')], SEPARATOR)
    : joinParts(['Kniha', getCategoryLabel(data.category), String(data.date)], SEPARATOR)

export const getBookCard = async ({ data }: CollectionEntry<'book'>): Promise<OgCard> => {
  const names = await getMainAuthorNames(data)
  return {
    key: routes.books.detail(data.slug).slice(1),
    alt: joinParts([`Kniha ${data.title}`, names.join(', ')], ', '),
    kicker: getBookKicker(data),
    title: tp(data.title),
    subtitle: names.join(SEPARATOR) || undefined,
    claim: data.claim ? tp(data.claim) : undefined,
    firstColor: data.color ?? FALLBACK_COLOR_FIRST,
    secondColor: data.bgColor ?? FALLBACK_COLOR_SECOND,
    visual: data.coverTop
      ? { kind: 'wide', image: data.coverTop }
      : { kind: 'spread', image: data.cover },
  }
}

export const getAuthorCard = async (
  entry: CollectionEntry<'author'>,
  books: CollectionEntry<'book'>[],
): Promise<OgCard> => {
  const { data } = entry
  const authoredBooks = books
    .filter(({ data: book }) =>
      book.authors.some(({ isMain, slug }) => isMain === true && slug.id === entry.id),
    )
    .toSorted((a, b) => b.data.order - a.data.order)
  const portraitColors = data.image ? await getImageColors(data.image) : undefined
  const name = getAuthorName(data)
  const lifeYears = data.birthDate
    ? data.deathDate
      ? `${String(data.birthDate.getUTCFullYear())} – ${String(data.deathDate.getUTCFullYear())}`
      : `${BORN_LABELS[data.gender]} ${String(data.birthDate.getUTCFullYear())}`
    : undefined
  return {
    key: routes.authors.detail(entry.id).slice(1),
    alt: joinParts([`Autor ${name}`, data.claim], ', '),
    kicker: joinParts(['Autor', lifeYears], SEPARATOR),
    title: tp(name),
    claim: data.claim ? tp(data.claim) : undefined,
    firstColor:
      portraitColors?.first ?? authoredBooks[0]?.data.color ?? FALLBACK_COLOR_FIRST,
    secondColor:
      portraitColors?.second ?? authoredBooks[0]?.data.bgColor ?? FALLBACK_COLOR_SECOND,
    visual: { kind: 'initial', text: getInitial(data.surname) },
    portrait: data.image,
  }
}

export const getEventCard = async ({
  data,
}: CollectionEntry<'event'>): Promise<OgCard> => {
  const book = data.book ? await getEntry(data.book) : undefined
  const { firstColor, secondColor } = getEventColors(book?.data)
  const poster = data.images?.[0]
  const place = splitEventPlace(data.place).name
  return {
    key: routes.events.detail(data.slug).slice(1),
    alt: joinParts([`Událost ${data.title}`, formatDate(data.date), place], ', '),
    kicker: joinParts(['Událost', formatDate(data.date), data.time], SEPARATOR),
    title: tp(data.title),
    subtitle: place,
    firstColor,
    secondColor,
    visual: poster
      ? getImageVisual(poster)
      : { kind: 'initial', text: getEventDateParts(data.date).day },
  }
}

export const getNewsCard = async ({ data }: CollectionEntry<'news'>): Promise<OgCard> => {
  const book = data.book ? await getEntry(data.book) : undefined
  const names = await getRefNames(data.authors)
  return {
    key: routes.news.detail(data.slug).slice(1),
    alt: joinParts([`Novinka ${data.title}`, formatDate(data.date)], ', '),
    kicker: joinParts(['Novinka', formatDate(data.date)], SEPARATOR),
    title: tp(data.title),
    subtitle: names.join(SEPARATOR) || book?.data.title,
    firstColor: book?.data.color ?? FALLBACK_COLOR_FIRST,
    secondColor: book?.data.bgColor ?? FALLBACK_COLOR_SECOND,
    visual: data.image
      ? getImageVisual(data.image)
      : { kind: 'initial', text: getInitial(data.title) },
  }
}

const getTextCard = (key: string, title: string): OgCard => ({
  key,
  alt: `${title} – ${BRAND}`,
  kicker: BRAND,
  title: tp(title),
  ...DEFAULT_COLORS,
  visual: { kind: 'initial', text: getInitial(title) },
})

const getListCard = (
  key: string,
  title: string,
  kicker: string,
  visual: OgVisual,
): OgCard => ({
  key,
  alt: `${title} – ${BRAND}`,
  kicker,
  title,
  ...DEFAULT_COLORS,
  visual,
})

export const getDefaultCard = (): OgCard => ({
  key: OG_DEFAULT_KEY,
  alt: BRAND,
  kicker: 'Knižní nakladatelství',
  title: BRAND,
  ...DEFAULT_COLORS,
  visual: { kind: 'initial', text: BRAND_INITIALS },
})

export const getHomeCard = (books: CollectionEntry<'book'>[]): OgCard => ({
  key: OG_HOME_KEY,
  alt: `${BRAND} – ${HOME_TITLE}`,
  kicker: BRAND,
  title: HOME_TITLE,
  claim: HOME_CLAIM,
  ...DEFAULT_COLORS,
  visual: {
    kind: 'mosaic',
    images: books.slice(0, MAX_MOSAIC_ITEMS).map(({ data }) => data.cover),
    grayscale: false,
  },
  largeLogo: true,
})

export const getBooksListCard = (books: CollectionEntry<'book'>[]) =>
  getListCard(
    routes.books.list().slice(1),
    'Knihy',
    joinParts([OVERVIEW_KICKER, pluralize(books.length, BOOK_PLURALS)], SEPARATOR),
    {
      kind: 'mosaic',
      images: books.slice(0, MAX_MOSAIC_ITEMS).map(({ data }) => data.cover),
      grayscale: false,
    },
  )

export const getCategoryCard = (
  category: (typeof CATEGORY_KEYS)[number],
  books: CollectionEntry<'book'>[],
) => {
  const categoryBooks = books.filter(({ data }) => data.category === category)
  return getListCard(
    routes.books.category(category).slice(1),
    `Knihy ${CATEGORIES[category].name}`,
    joinParts(
      [OVERVIEW_KICKER, pluralize(categoryBooks.length, BOOK_PLURALS)],
      SEPARATOR,
    ),
    {
      kind: 'mosaic',
      images: categoryBooks.slice(0, MAX_MOSAIC_ITEMS).map(({ data }) => data.cover),
      grayscale: false,
    },
  )
}

export const getAuthorsListCard = async (
  authors: CollectionEntry<'author'>[],
  books: CollectionEntry<'book'>[],
) => {
  const groups = await getAuthorIndex()
  const count = groups.flatMap(({ entries }) => entries).length
  const portraits = books
    .flatMap(({ data }) => data.authors.filter(({ isMain }) => isMain === true))
    .map(({ slug }) => authors.find(({ id }) => id === slug.id)?.data.image)
    .filter(isDefined)
  return getListCard(
    routes.authors.list().slice(1),
    'Autoři',
    joinParts([OVERVIEW_KICKER, pluralize(count, AUTHOR_PLURALS)], SEPARATOR),
    {
      kind: 'mosaic',
      images: [...new Map(portraits.map((image) => [image.src, image])).values()].slice(
        0,
        MAX_MOSAIC_ITEMS,
      ),
      grayscale: true,
    },
  )
}

export const getEventsListCard = (events: CollectionEntry<'event'>[]) =>
  getListCard(
    routes.events.list().slice(1),
    'Události',
    joinParts([OVERVIEW_KICKER, pluralize(events.length, EVENT_PLURALS)], SEPARATOR),
    events.some(({ data }) => isDefined(data.images?.[0]))
      ? {
          kind: 'mosaic',
          images: events
            .toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime())
            .flatMap(({ data }) => data.images?.[0] ?? [])
            .slice(0, MAX_MOSAIC_ITEMS - 2),
          grayscale: false,
        }
      : { kind: 'initial', text: 'U' },
  )

export const getNewsListCard = (news: CollectionEntry<'news'>[]) =>
  getListCard(
    routes.news.list().slice(1),
    'Novinky',
    joinParts([OVERVIEW_KICKER, pluralize(news.length, NEWS_PLURALS)], SEPARATOR),
    { kind: 'initial', text: 'N' },
  )

export const getLangCard = (key: string, lang: Lang) =>
  getTextCard(key, aboutText[lang].title)

export const getPageCard = (page: CollectionEntry<'page'>) =>
  getTextCard(page.id, page.data.title)

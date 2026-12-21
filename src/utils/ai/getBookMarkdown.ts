import type { CollectionEntry } from 'astro:content'
import { getEntry } from 'astro:content'
import { isDefined } from 'narrowland'

import { CATEGORIES, routes } from '@/routes'
import { formatPrice } from '@/utils/formatPrice'
import { joinWords } from '@/utils/joinWords'
import { ROLE_ORDER, rolesMap } from '@/utils/rolesMap'
import { getAuthorName } from '@/utils/schema/person'
import { toAbsoluteUrl } from '@/utils/schema/url'
import type { StockLevel } from '@/utils/stock/types'

type BookEntry = CollectionEntry<'book'>

type BookMarkdownInput = {
  book: BookEntry
  site: URL
  availability?: StockLevel['dostupnost']
}

const AVAILABILITY_LABELS = {
  available: 'skladem',
  low: 'poslední kusy skladem',
  soldOut: 'vyprodáno',
} as const satisfies Record<StockLevel['dostupnost'], string>

const getContributors = ({ data }: BookEntry) =>
  [...new Set(data.authors.map(({ slug }) => slug.id))].map((id) => ({
    id,
    roles: new Set(
      data.authors.filter(({ slug }) => slug.id === id).flatMap(({ role }) => role),
    ),
  }))

const getContributorLines = async (book: BookEntry, site: URL) =>
  (
    await Promise.all(
      getContributors(book).map(async ({ id, roles }) => {
        const person = await getEntry('author', id)
        if (!person) {
          return undefined
        }
        const roleText = joinWords(
          ROLE_ORDER.filter((role) => roles.has(role))
            .map((role) => rolesMap[role]?.perfect[person.data.gender])
            .filter(isDefined),
        )
        const url = toAbsoluteUrl(site, routes.authors.detail(person.data.slug))
        return `- [${getAuthorName(person.data)}](${url}): ${roleText}`
      }),
    )
  ).filter(isDefined)

const getOfferLines = ({ book, availability }: BookMarkdownInput) => {
  const { data } = book
  if (data.isUpcoming === true) {
    const releaseNote = data.releaseNote ? `, ${data.releaseNote}` : ''
    return [`- Stav: připravujeme${releaseNote}`]
  }
  return [
    data.price === undefined ? undefined : `- Cena: ${formatPrice(data.price)}`,
    availability === undefined
      ? undefined
      : `- Dostupnost: ${AVAILABILITY_LABELS[availability]}`,
  ].filter(isDefined)
}

const getFactLines = ({ data }: BookEntry) =>
  [
    `- Kategorie: ${CATEGORIES[data.category].name}`,
    data.originalName ? `- Původní název: ${data.originalName}` : undefined,
    `- Rok: ${String(data.date)}`,
    data.pagesCount ? `- Počet stran: ${String(data.pagesCount)}` : undefined,
    data.width && data.height
      ? `- Rozměry: ${String(data.width)} × ${String(data.height)} mm`
      : undefined,
    data.paper ? `- Papír: ${data.paper}` : undefined,
    data.font ? `- Písmo: ${data.font}` : undefined,
    data.isbn ? `- ISBN: ${data.isbn}` : undefined,
    data.kosmasUrl ? `- Kosmas: ${data.kosmasUrl}` : undefined,
    data.databazeknihUrl ? `- Databáze knih: ${data.databazeknihUrl}` : undefined,
  ].filter(isDefined)

export const getBookMarkdown = async (input: BookMarkdownInput) => {
  const { book, site } = input
  const { data } = book
  const url = toAbsoluteUrl(site, routes.books.detail(data.slug))
  const sections = [
    `# ${data.title}`,
    data.claim ? `> ${data.claim}` : undefined,
    `Kniha nakladatelství Přestupní stanice. Stránka knihy: ${url}`,
    ['## Autoři a spolupracovníci', ...(await getContributorLines(book, site))].join(
      '\n',
    ),
    ['## Údaje', ...getOfferLines(input), ...getFactLines(book)].join('\n'),
    book.body?.trim() ? `## Anotace\n\n${book.body.trim()}` : undefined,
  ]
  return `${sections.filter(isDefined).join('\n\n')}\n`
}

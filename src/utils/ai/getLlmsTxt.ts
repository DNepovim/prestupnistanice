import type { CollectionEntry } from 'astro:content'
import { getCollection, getEntry } from 'astro:content'
import { isDefined } from 'narrowland'

import {
  CONTACT_EMAIL,
  FACEBOOK_PAGE_URL,
  PUBLISHER,
  SHOP_EMAIL,
  TIME_ZONE,
} from '@/consts'
import { routes } from '@/routes'
import { getEventExcerpt } from '@/utils/getEventExcerpt'
import { getExcerptText } from '@/utils/getExcerptText'
import { joinWords } from '@/utils/joinWords'
import { getAuthorName } from '@/utils/schema/person'
import { toAbsoluteUrl } from '@/utils/schema/url'
import { SITE_DESCRIPTION } from '@/utils/seo/metaDescription'

const ONE_LINE_LENGTH = 200

const dateFormat = new Intl.DateTimeFormat('cs-CZ', {
  dateStyle: 'long',
  timeZone: TIME_ZONE,
})

const toOneLine = (text: string | undefined) => text?.replace(/\s+/g, ' ').trim()

const toListItem = (title: string, url: string, description?: string) =>
  description ? `- [${title}](${url}): ${description}` : `- [${title}](${url})`

const getBookLine = async (site: URL, { data, body }: CollectionEntry<'book'>) => {
  const authors = await Promise.all(
    data.authors
      .filter((author) => author.isMain && author.role.includes('author'))
      .map(async (author) => getEntry('author', author.slug.id)),
  )
  const authorsLine = joinWords(
    authors.filter(isDefined).map((author) => getAuthorName(author.data)),
  )
  const summary = toOneLine(
    data.claim ?? (body ? getExcerptText(body, ONE_LINE_LENGTH) : undefined),
  )
  const status = data.isUpcoming === true ? 'připravujeme. ' : ''
  return toListItem(
    authorsLine ? `${data.title} – ${authorsLine}` : data.title,
    toAbsoluteUrl(site, routes.books.markdown(data.slug)),
    summary ? `${status}${summary}` : status.replace(/\. $/, ''),
  )
}

const getAuthorLine = (site: URL, { data, body }: CollectionEntry<'author'>) =>
  toListItem(
    getAuthorName(data),
    toAbsoluteUrl(site, routes.authors.detail(data.slug)),
    toOneLine(data.claim ?? (body ? getExcerptText(body, ONE_LINE_LENGTH) : undefined)),
  )

const getEventLine = (site: URL, { data, body }: CollectionEntry<'event'>) => {
  const time = data.time ? ` v ${data.time}` : ''
  return toListItem(
    data.title,
    toAbsoluteUrl(site, routes.events.detail(data.slug)),
    [
      `${dateFormat.format(data.date)}${time}, ${data.place}`,
      toOneLine(getEventExcerpt(body, data.description)),
    ]
      .filter(isDefined)
      .join('. '),
  )
}

const getPageLine = (site: URL, { id, data }: CollectionEntry<'page'>) =>
  toListItem(
    data.title,
    toAbsoluteUrl(site, routes.page(id)),
    toOneLine(data.description),
  )

const section = (title: string, lines: string[]) => `## ${title}\n\n${lines.join('\n')}`

export const getLlmsTxt = async (site: URL) => {
  const books = (await getCollection('book')).toSorted(
    (a, b) => b.data.order - a.data.order,
  )
  const authors = (await getCollection('author')).toSorted((a, b) =>
    a.data.surname.localeCompare(b.data.surname, 'cs'),
  )
  const events = (await getCollection('event')).toSorted(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  )
  const pages = await getCollection('page')

  const intro = [
    `# ${PUBLISHER.name}`,
    `> ${SITE_DESCRIPTION}`,
    [
      `Web: ${toAbsoluteUrl(site, routes.homepage())}`,
      `Kontakt: ${CONTACT_EMAIL}`,
      `Objednávky a obchod: ${SHOP_EMAIL}`,
      `Adresa: ${PUBLISHER.streetAddress}, ${PUBLISHER.postalCode} ${PUBLISHER.addressLocality}`,
      `Facebook: ${FACEBOOK_PAGE_URL}`,
    ].join('\n'),
  ]

  const sections = [
    section(
      'Knihy',
      await Promise.all(books.map(async (book) => getBookLine(site, book))),
    ),
    section(
      'Autoři',
      authors.map((author) => getAuthorLine(site, author)),
    ),
    section(
      'Události',
      events.map((event) => getEventLine(site, event)),
    ),
    section(
      'Informace',
      pages.map((page) => getPageLine(site, page)),
    ),
  ]

  return `${[...intro, ...sections].join('\n\n')}\n`
}

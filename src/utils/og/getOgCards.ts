import { getCollection } from 'astro:content'

import { routes } from '@/routes'
import { getSortedNews } from '@/utils/newsPaging'
import {
  CATEGORY_KEYS,
  getAuthorCard,
  getAuthorsListCard,
  getBookCard,
  getBooksListCard,
  getCategoryCard,
  getDefaultCard,
  getEventCard,
  getEventsListCard,
  getHomeCard,
  getLangCard,
  getNewsCard,
  getNewsListCard,
  getPageCard,
} from '@/utils/og/buildCards'
import { OG_DEFAULT_KEY, OG_HOME_KEY } from '@/utils/og/constants'
import type { OgCard } from '@/utils/og/types'

const NEWS_LIST_KEY = routes.news.list().slice(1)
const NEWS_PAGING_PREFIX = `${routes.news.list()}/strana/`

const cardsCache = new Map<'cards', Promise<OgCard[]>>()

const loadCards = async () => {
  const [books, authors, events, pages, news] = await Promise.all([
    getCollection('book').then((entries) =>
      entries.toSorted((a, b) => b.data.order - a.data.order),
    ),
    getCollection('author'),
    getCollection('event'),
    getCollection('page'),
    getSortedNews(),
  ])
  const cards = [
    getHomeCard(books),
    getBooksListCard(books),
    ...CATEGORY_KEYS.map((category) => getCategoryCard(category, books)),
    await getAuthorsListCard(authors, books),
    getEventsListCard(events),
    getNewsListCard(news),
    getLangCard(routes.about().slice(1), 'cs'),
    getLangCard(routes.english().slice(1), 'en'),
    getLangCard(routes.german().slice(1), 'de'),
    ...pages.map(getPageCard),
    ...(await Promise.all(books.map(getBookCard))),
    ...(await Promise.all(authors.map(async (author) => getAuthorCard(author, books)))),
    ...(await Promise.all(events.map(getEventCard))),
    ...(await Promise.all(news.map(getNewsCard))),
    getDefaultCard(),
  ]
  return [...new Map(cards.map((card) => [card.key, card])).values()]
}

export const getOgCards = () => {
  const cached = cardsCache.get('cards')
  if (cached) {
    return cached
  }
  const loaded = loadCards()
  cardsCache.set('cards', loaded)
  return loaded
}

const toKey = (pathname: string) => pathname.replace(/^\/|\/$/g, '') || OG_HOME_KEY

export const findOgCard = async (pathname: string) => {
  const cards = await getOgCards()
  const key = toKey(pathname)
  const fallbackKey = `/${key}`.startsWith(NEWS_PAGING_PREFIX)
    ? NEWS_LIST_KEY
    : OG_DEFAULT_KEY
  return (
    cards.find((card) => card.key === key) ??
    cards.find((card) => card.key === fallbackKey) ??
    getDefaultCard()
  )
}

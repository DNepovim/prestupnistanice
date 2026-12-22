const SLUGS = {
  books: 'knihy',
  auhtors: 'autori',
  events: 'udalosti',
  samples: 'ukazky',
  news: 'novinky',
  cart: 'kosik',
  thanks: 'dekujeme',
  orderStatus: 'objednavka',
  conditions: 'podminky',
  terms: 'obchodni-podminky',
  withdrawal: 'odstoupeni-od-smlouvy',
  privacy: 'ochrana-osobnich-udaju',
  about: 'o-nakladatelstvi',
  english: 'english',
  german: 'nemecky',
  newsletterConfirmed: 'newsletter/potvrzeno',
}

export const CATEGORIES = {
  all: { name: 'pro všechny', slug: '' },
  forKids: { name: 'pro děti', slug: 'pro-deti' },
  philosophy: { name: 'pro filosofy', slug: 'pro-filosofy' },
  novel: { name: 'pro romantiky', slug: 'pro-romantiky' },
  poetry: { name: 'pro poéty', slug: 'pro-poety' },
} as const

export type CategoryKey = keyof typeof CATEGORIES
export type CategorySlug = (typeof CATEGORIES)[CategoryKey]['slug']

export const categoriesSlugToKey = {
  '': 'all',
  'pro-deti': 'forKids',
  'pro-filosofy': 'philosophy',
  'pro-romantiky': 'novel',
  'pro-poety': 'poetry',
} as const

export const categoryKeys = [
  '',
  'pro-deti',
  'pro-filosofy',
  'pro-romantiky',
  'pro-poety',
] as const

export const LEGAL_SLUGS = [SLUGS.terms, SLUGS.withdrawal, SLUGS.privacy] as const

export const routes = {
  homepage: () => '/',
  books: {
    list: () => `/${SLUGS.books}`,
    detail: (slug: string) => `/${SLUGS.books}/${slug}`,
    markdown: (slug: string) => `/${SLUGS.books}/${slug}.md`,
    category: (key: keyof typeof CATEGORIES) =>
      [`/${SLUGS.books}`, CATEGORIES[key].slug].filter(Boolean).join('/'),
  },
  authors: {
    list: () => `/${SLUGS.auhtors}`,
    detail: (slug: string) => `/${SLUGS.auhtors}/${slug}`,
  },
  events: {
    list: () => `/${SLUGS.events}`,
    detail: (slug: string) => `/${SLUGS.events}/${slug}`,
  },
  news: {
    list: (page = 1) =>
      page > 1 ? `/${SLUGS.news}/strana/${String(page)}` : `/${SLUGS.news}`,
    detail: (slug: string) => `/${SLUGS.news}/${slug}`,
  },
  samples: {
    page: (slug: string, index: number) =>
      `/${SLUGS.samples}/${slug}/${String(index + 1)}.webp`,
    largePage: (slug: string, index: number) =>
      `/${SLUGS.samples}/${slug}/velke/${String(index + 1)}.webp`,
  },
  cart: () => `/${SLUGS.cart}`,
  thanks: () => `/${SLUGS.thanks}`,
  orderStatus: (token: string) => `/${SLUGS.orderStatus}/${token}`,
  conditions: () => `/${SLUGS.conditions}`,
  terms: () => `/${SLUGS.conditions}/${SLUGS.terms}`,
  withdrawal: () => `/${SLUGS.conditions}/${SLUGS.withdrawal}`,
  complaints: () => `/${SLUGS.conditions}/${SLUGS.terms}#reklamacni-rad`,
  privacy: () => `/${SLUGS.conditions}/${SLUGS.privacy}`,
  page: (id: string) =>
    LEGAL_SLUGS.some((slug) => slug === id) ? `/${SLUGS.conditions}/${id}` : `/${id}`,
  about: () => `/${SLUGS.about}`,
  english: () => `/${SLUGS.english}`,
  german: () => `/${SLUGS.german}`,
  newsletterConfirmed: () => `/${SLUGS.newsletterConfirmed}`,
  internal: {
    index: () => '/interni',
    books: () => '/interni/knihy',
    authors: () => '/interni/autori',
    imageSpecs: () => '/interni/rozmery',
    services: () => '/interni/sluzby',
  },
  api: {
    kosmasStatus: (slug: string) => `/api/kosmas/${slug}`,
    order: () => '/api/objednavka',
    newsletter: () => '/api/prihlaseni-k-odberu',
    stock: () => '/api/sklad',
    notionWebhook: () => '/api/notion-webhook',
  },
}

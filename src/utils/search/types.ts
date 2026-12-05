import type { CategoryKey } from '@/routes'

export type SearchCategoryKey = Exclude<CategoryKey, 'all'>

export type SearchImage = {
  src: string
  width: number
  height: number
}

export type SearchBook = {
  slug: string
  title: string
  year: number
  category: SearchCategoryKey
  authorSlugs: string[]
  authorsLabel: string
  collaboratorsLabel: string
  cover: SearchImage
  colors: { first: string; second: string }
}

export type SearchAuthor = {
  slug: string
  name: string
  life: string
  initials: string
  portrait?: SearchImage
  bookSlugs: string[]
  themeBookSlug: string
}

export type SearchCollaborator = {
  slug: string
  name: string
  initials: string
  portrait?: SearchImage
  roles: string
  bookSlugs: string[]
  themeBookSlug: string
}

export type SearchIndex = {
  books: SearchBook[]
  authors: SearchAuthor[]
  collaborators: SearchCollaborator[]
  themes: Record<string, string>
}

export type SearchEntity =
  | { id: string; kind: 'category'; key: SearchCategoryKey }
  | { id: string; kind: 'author'; author: SearchAuthor }
  | { id: string; kind: 'collaborator'; collaborator: SearchCollaborator }
  | { id: string; kind: 'book'; book: SearchBook; indented: boolean }

export type SearchPreviewEntity = Extract<SearchEntity, { kind: 'book' | 'category' }>

export type SearchResult = {
  entities: SearchEntity[]
  terms: string[]
  matchedBookSlugs: ReadonlySet<string>
}

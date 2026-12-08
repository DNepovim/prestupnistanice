import type { CollectionEntry } from 'astro:content'

import { getSlugFromPath } from '@/utils/getSlugFromPath'
import { rolesMap, type RoleKey } from '@/utils/rolesMap'

type Book = CollectionEntry<'book'>
type Gender = CollectionEntry<'author'>['data']['gender']

export type RoleBooks = {
  role: RoleKey
  books: Book[]
}

const AUTHOR_ROLE_ORDER = [
  'author',
  'translate',
  'supereditor',
  'editor',
  'reviewer',
  'consultation',
  'corrector',
  'typesetting',
  'cover',
  'illustration',
] as const satisfies readonly RoleKey[]

const ROLE_ANCHORS = {
  author: 'napsal',
  translate: 'prelozil',
  supereditor: 'odpovedne-redigoval',
  editor: 'redigoval',
  reviewer: 'recenzoval',
  consultation: 'konzultoval',
  corrector: 'korigoval',
  typesetting: 'vysazel',
  cover: 'navrhl-obalku',
  illustration: 'ilustroval',
} as const satisfies Record<RoleKey, string>

export const BOOKS_SECTION_ID = 'knihy'

export const getRoleAnchor = (role: RoleKey) =>
  `${BOOKS_SECTION_ID}-${ROLE_ANCHORS[role]}`

export const getRoleVerb = (role: RoleKey, gender: Gender) =>
  rolesMap[role]?.perfect[gender] ?? ''

export const groupBooksByRole = (books: Book[], authorSlug: string): RoleBooks[] =>
  AUTHOR_ROLE_ORDER.flatMap((role) => {
    const roleBooks = books.filter((book) =>
      book.data.authors.some(
        (credit) =>
          getSlugFromPath(credit.author) === authorSlug && credit.role.includes(role),
      ),
    )
    return roleBooks.length > 0 ? [{ role, books: roleBooks }] : []
  })

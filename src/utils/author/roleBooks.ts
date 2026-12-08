import type { CollectionEntry } from 'astro:content'

import { getSlugFromPath } from '@/utils/getSlugFromPath'
import { ROLE_ORDER, type RoleKey } from '@/utils/rolesMap'

type Book = CollectionEntry<'book'>

export type RoleBooks = {
  role: RoleKey
  books: Book[]
}

const SENIORITY_SWAP = { editor: 'supereditor', supereditor: 'editor' } as const

const AUTHOR_ROLE_ORDER: RoleKey[] = ROLE_ORDER.map((role) =>
  role === 'editor' || role === 'supereditor' ? SENIORITY_SWAP[role] : role,
)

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

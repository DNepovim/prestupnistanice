import type { CollectionEntry } from 'astro:content'

import { getSlugFromPath } from '@/utils/getSlugFromPath'
import { ROLE_ORDER, type RoleKey } from '@/utils/rolesMap'

type Book = CollectionEntry<'book'>

type RoleBooks = {
  role: RoleKey
  books: Book[]
}

const SENIORITY_SWAP = { editor: 'supereditor', supereditor: 'editor' } as const

const AUTHOR_ROLE_ORDER: RoleKey[] = ROLE_ORDER.map((role) =>
  role === 'editor' || role === 'supereditor' ? SENIORITY_SWAP[role] : role,
)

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

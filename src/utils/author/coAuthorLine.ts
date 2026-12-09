import { getEntries, type CollectionEntry } from 'astro:content'

import { tp } from '@/utils/tp'

const joinNames = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(', ')} a\u00a0${names.at(-1) ?? ''}`
    : (names[0] ?? '')

export const getCoAuthorLine = async (
  book: CollectionEntry<'book'>,
  authorSlug: string,
) => {
  const coAuthors = await getEntries(
    book.data.authors
      .filter((credit) => credit.isMain && credit.slug.id !== authorSlug)
      .map((credit) => credit.slug),
  )
  const names = coAuthors.flatMap(({ data }) =>
    data.firstnameSeventh && data.surnameSeventh
      ? [`${data.firstnameSeventh} ${data.surnameSeventh}`]
      : [],
  )
  return names.length > 0 ? tp(`s ${joinNames(names)}`) : undefined
}

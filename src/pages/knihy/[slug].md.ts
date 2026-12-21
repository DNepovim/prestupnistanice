import type { APIRoute, GetStaticPaths } from 'astro'
import type { CollectionEntry } from 'astro:content'
import { getCollection } from 'astro:content'

import { getBookMarkdown } from '@/utils/ai/getBookMarkdown'
import { requireSite } from '@/utils/schema/url'
import { getStock } from '@/utils/stock/getStock'

export const getStaticPaths = (async () => {
  const books = await getCollection('book')
  return books.map((book) => ({ params: { slug: book.data.slug }, props: { book } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ book: CollectionEntry<'book'> }> = async ({
  props,
  site,
}) => {
  const { book } = props
  const stock = book.data.isUpcoming === true ? {} : await getStock()
  const body = await getBookMarkdown({
    book,
    site: requireSite(site),
    availability: stock[book.data.slug]?.dostupnost,
  })
  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}

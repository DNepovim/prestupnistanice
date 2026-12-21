import type { APIRoute, GetStaticPaths } from 'astro'
import { getCollection } from 'astro:content'
import sharp from 'sharp'

import { getSamplePages, SAMPLE_PAGE_WIDTH, type SamplePage } from '@/utils/samplePages'

export const getStaticPaths = (async () => {
  const books = await getCollection('book')
  const pages = await Promise.all(
    books.map(async (book) =>
      (await getSamplePages(book)).map((samplePage, index) => ({
        params: { slug: book.data.slug, page: String(index + 1) },
        props: { samplePage },
      })),
    ),
  )
  return pages.flat()
}) satisfies GetStaticPaths

export const GET: APIRoute<{ samplePage: SamplePage }> = async ({ props }) => {
  const { file, width } = props.samplePage
  const body = await sharp(file)
    .resize({ width: Math.min(SAMPLE_PAGE_WIDTH, width) })
    .webp()
    .toBuffer()
  return new Response(new Uint8Array(body), {
    headers: { 'Content-Type': 'image/webp' },
  })
}

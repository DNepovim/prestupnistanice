import { dirname, resolve } from 'node:path'
import type { CollectionEntry } from 'astro:content'
import sharp from 'sharp'

export const SAMPLE_PAGE_WIDTH = 1100
export const SAMPLE_PAGE_LARGE_WIDTH = 2200

export type SamplePage = {
  file: string
  width: number
  height: number
}

const readSamplePage = async (bookSlug: string, file: string): Promise<SamplePage> => {
  const { width, height } = await sharp(file)
    .metadata()
    .catch((error: unknown) => {
      throw new Error(
        `Ukázka knihy ${bookSlug} se nedá načíst (${file}): ${error instanceof Error ? error.message : 'neznámá chyba'}`,
        { cause: error },
      )
    })
  return { file, width, height }
}

export const getSamplePages = async ({
  data,
  filePath,
}: CollectionEntry<'book'>): Promise<SamplePage[]> => {
  if (filePath === undefined) {
    throw new Error(`Kniha ${data.slug} nemá cestu k souboru, ukázky nelze najít`)
  }
  return Promise.all(
    (data.samplePages ?? []).map(async (path) =>
      readSamplePage(data.slug, resolve(process.cwd(), dirname(filePath), path)),
    ),
  )
}

const pathsCache: { current?: ReturnType<typeof readSamplePagePaths> } = {}

const readSamplePagePaths = async (
  books: CollectionEntry<'book'>[],
): Promise<
  { params: { slug: string; page: string }; props: { samplePage: SamplePage } }[]
> =>
  (
    await Promise.all(
      books.map(async (book) =>
        (await getSamplePages(book)).map((samplePage, index) => ({
          params: { slug: book.data.slug, page: String(index + 1) },
          props: { samplePage },
        })),
      ),
    )
  ).flat()

export const getSamplePagePaths = (books: CollectionEntry<'book'>[]) => {
  pathsCache.current ??= readSamplePagePaths(books)
  return pathsCache.current
}

export const renderSamplePage = async (
  { file, width }: SamplePage,
  maxWidth: number,
): Promise<Response> => {
  const body = await sharp(file)
    .resize({ width: Math.min(maxWidth, width) })
    .webp()
    .toBuffer()
  return new Response(new Uint8Array(body), {
    headers: { 'Content-Type': 'image/webp' },
  })
}

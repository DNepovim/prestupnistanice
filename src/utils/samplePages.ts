import { dirname, resolve } from 'node:path'
import type { CollectionEntry } from 'astro:content'
import sharp from 'sharp'

export const SAMPLE_PAGE_WIDTH = 1100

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

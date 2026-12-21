import { dirname, resolve } from 'node:path'
import type { CollectionEntry } from 'astro:content'
import sharp from 'sharp'

export const SAMPLE_PAGE_WIDTH = 1100

export type SamplePage = {
  file: string
  width: number
  height: number
}

export const getSamplePages = async ({
  data,
  filePath,
}: CollectionEntry<'book'>): Promise<SamplePage[]> =>
  Promise.all(
    (data.samplePages ?? []).map(async (path) => {
      const file = resolve(process.cwd(), dirname(filePath ?? ''), path)
      const { width, height } = await sharp(file).metadata()
      return { file, width, height }
    }),
  )

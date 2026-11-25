import type { ImageMetadata } from 'astro'
import { getImage } from 'astro:assets'

const FUNDING_COVER_WIDTH = 480

type FundingCover = { src: string; width: number; height: number }

export const getFundingCover = async (image: ImageMetadata): Promise<FundingCover> => {
  const width = Math.min(FUNDING_COVER_WIDTH, image.width)
  const { src } = await getImage({ src: image, width })
  return { src, width, height: Math.round((width * image.height) / image.width) }
}

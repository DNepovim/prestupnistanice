import type { ImageMetadata } from 'astro'
import sharp from 'sharp'

import { getImageFilePath } from '@/utils/getImageFilePath'

type ImageRequest = {
  width: number
  height: number
  grayscale?: boolean
}

export type OgImage = {
  src: string
  width: number
  height: number
}

const WHITE = '#ffffff'
const JPEG_QUALITY = 88

const imageCache = new Map<string, Promise<OgImage>>()

const toDataUri = (mime: string, data: Buffer | string) =>
  `data:${mime};base64,${Buffer.from(data).toString('base64')}`

export const toSvgDataUri = (svg: string) => toDataUri('image/svg+xml', svg)

export const toJpegDataUri = (data: Buffer) => toDataUri('image/jpeg', data)

export const prepareImage = (
  image: ImageMetadata,
  { width, height, grayscale = false }: ImageRequest,
) => {
  const key = `${image.src}|${String(width)}x${String(height)}|${String(grayscale)}`
  const cached = imageCache.get(key)
  if (cached) {
    return cached
  }
  const prepared = sharp(getImageFilePath(image))
    .rotate()
    .resize(width, height, { fit: 'cover', position: sharp.strategy.attention })
    .flatten({ background: WHITE })
    .grayscale(grayscale)
    .jpeg({ quality: JPEG_QUALITY })
    .toBuffer()
    .then((data) => ({ src: toJpegDataUri(data), width, height }))
  imageCache.set(key, prepared)
  return prepared
}

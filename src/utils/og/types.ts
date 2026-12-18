import type { ImageMetadata } from 'astro'

export type OgVisual =
  | { kind: 'wide'; image: ImageMetadata }
  | { kind: 'fill'; image: ImageMetadata }
  | { kind: 'spread'; image: ImageMetadata }
  | { kind: 'mosaic'; images: ImageMetadata[]; grayscale: boolean }
  | { kind: 'initial'; text: string }

export type OgCard = {
  key: string
  alt: string
  kicker: string
  title: string
  subtitle?: string
  claim?: string
  firstColor: string
  secondColor: string
  visual: OgVisual
  portrait?: ImageMetadata
  largeLogo?: boolean
}

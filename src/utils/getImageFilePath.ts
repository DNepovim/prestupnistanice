import { join } from 'node:path'
import type { ImageMetadata } from 'astro'

const contentImages = import.meta.glob<ImageMetadata>(
  '/src/content/images/**/*.{png,jpg,jpeg,gif,GIF,webp,avif,svg}',
  {
    eager: true,
    import: 'default',
  },
)

export const getImageFilePath = ({ src }: ImageMetadata) => {
  const [sourcePath] =
    Object.entries(contentImages).find(([, image]) => image.src === src) ?? []
  return sourcePath
    ? join(process.cwd(), sourcePath)
    : decodeURIComponent(src.split('?')[0] ?? src)
}

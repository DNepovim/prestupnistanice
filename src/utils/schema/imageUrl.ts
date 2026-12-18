import type { ImageMetadata } from 'astro'
import { getImage } from 'astro:assets'

import { toAbsoluteUrl } from '@/utils/schema/url'

const SCHEMA_IMAGE_WIDTH = 1200

export const getSchemaImageUrl = async (site: URL, src: ImageMetadata | undefined) =>
  src === undefined
    ? undefined
    : toAbsoluteUrl(site, (await getImage({ src, width: SCHEMA_IMAGE_WIDTH })).src)

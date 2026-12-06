import type { ImageMetadata } from 'astro'
import { colord, type HslColor } from 'colord'
import sharp from 'sharp'

type ImageColors = {
  first: string
  second: string
}

type Sample = {
  hsl: HslColor
  weight: number
}

type Bin = {
  hue: number
  weight: number
  samples: Sample[]
}

const SAMPLE_SIZE = 64
const HUE_BINS = 12
const MIN_SATURATION = 15
const MIN_LIGHTNESS = 20
const MAX_LIGHTNESS = 85
const MIN_USABLE_SHARE = 0.1
const SECOND_BIN_MIN_SHARE = 0.4
const SECOND_BIN_MIN_HUE_DISTANCE = 40
const FIRST_SATURATION_RANGE = [45, 85] as const
const FIRST_LIGHTNESS_RANGE = [32, 58] as const
const SECOND_SATURATION = 65
const SECOND_LIGHTNESS = 60
const CENTER_WEIGHT_FALLOFF = 0.6

const colorsCache = new Map<string, Promise<ImageColors | undefined>>()

const clamp = (value: number, [min, max]: readonly [number, number]) =>
  Math.min(max, Math.max(min, value))

const hueDistance = (a: number, b: number) => {
  const diff = Math.abs(a - b) % 360
  return Math.min(diff, 360 - diff)
}

const toFilePath = ({ src, fsPath }: ImageMetadata & { fsPath?: string }) =>
  fsPath ?? decodeURIComponent((src.split('?')[0] ?? src).replace(/^\/@fs/, ''))

const averageHue = (samples: Sample[]) => {
  const { x, y } = samples.reduce(
    (acc, { hsl, weight }) => ({
      x: acc.x + Math.cos((hsl.h * Math.PI) / 180) * weight,
      y: acc.y + Math.sin((hsl.h * Math.PI) / 180) * weight,
    }),
    { x: 0, y: 0 },
  )
  return (Math.atan2(y, x) * 180) / Math.PI + (y < 0 ? 360 : 0)
}

const weightedMean = (samples: Sample[], pick: (hsl: HslColor) => number) => {
  const total = samples.reduce((sum, { weight }) => sum + weight, 0)
  return samples.reduce((sum, { hsl, weight }) => sum + pick(hsl) * weight, 0) / total
}

const toBins = (samples: Sample[]): Bin[] =>
  Object.values(
    Object.groupBy(samples, ({ hsl }) =>
      String(Math.floor((hsl.h / 360) * HUE_BINS) % HUE_BINS),
    ),
  )
    .flatMap((group) => (group ? [group] : []))
    .map((group) => ({
      hue: averageHue(group),
      weight: group.reduce((sum, { weight }) => sum + weight, 0),
      samples: group,
    }))
    .toSorted((a, b) => b.weight - a.weight)

const computeColors = async (path: string): Promise<ImageColors | undefined> => {
  const { data, info } = await sharp(path)
    .resize(SAMPLE_SIZE, SAMPLE_SIZE, { fit: 'inside' })
    .flatten({ background: '#ffffff' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const pixels = Array.from({ length: info.width * info.height }, (_, index) => {
    const offset = index * info.channels
    const hsl = colord({
      r: data[offset] ?? 0,
      g: data[offset + 1] ?? 0,
      b: data[offset + 2] ?? 0,
    }).toHsl()
    const dx = ((index % info.width) / info.width - 0.5) * 2
    const dy = (Math.floor(index / info.width) / info.height - 0.5) * 2
    const centerWeight = 1 - CENTER_WEIGHT_FALLOFF * Math.min(1, Math.hypot(dx, dy))
    return { hsl, weight: (hsl.s / 100) * centerWeight }
  })

  const usable = pixels.filter(
    ({ hsl }) =>
      hsl.s >= MIN_SATURATION && hsl.l >= MIN_LIGHTNESS && hsl.l <= MAX_LIGHTNESS,
  )

  const [top, ...rest] = toBins(usable)

  if (!top || usable.length / pixels.length < MIN_USABLE_SHARE) {
    return undefined
  }

  const first = colord({
    h: top.hue,
    s: clamp(
      weightedMean(top.samples, ({ s }) => s),
      FIRST_SATURATION_RANGE,
    ),
    l: clamp(
      weightedMean(top.samples, ({ l }) => l),
      FIRST_LIGHTNESS_RANGE,
    ),
  })

  const runnerUp = rest.find(
    (bin) =>
      bin.weight >= top.weight * SECOND_BIN_MIN_SHARE &&
      hueDistance(bin.hue, top.hue) >= SECOND_BIN_MIN_HUE_DISTANCE,
  )

  const second = runnerUp
    ? colord({
        h: runnerUp.hue,
        s: clamp(
          weightedMean(runnerUp.samples, ({ s }) => s),
          FIRST_SATURATION_RANGE,
        ),
        l: SECOND_LIGHTNESS,
      })
    : colord({ h: top.hue, s: SECOND_SATURATION, l: SECOND_LIGHTNESS })

  return { first: first.toHex(), second: second.toHex() }
}

export const getImageColors = (
  image: ImageMetadata,
): Promise<ImageColors | undefined> => {
  const path = toFilePath(image)
  const cached = colorsCache.get(path)
  if (cached) {
    return cached
  }
  const computed = computeColors(path).catch(() => undefined)
  colorsCache.set(path, computed)
  return computed
}

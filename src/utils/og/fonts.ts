import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { create, type Font } from 'fontkit'

type FontStyle = 'normal' | 'italic'
type FontWeight = 500 | 600 | 800

type FontFace = {
  name: string
  weight: FontWeight
  style: FontStyle
  data: Buffer
  font: Font
}

type FontSpec = {
  name: string
  packageName: string
  weight: FontWeight
  style: FontStyle
}

type TextMetrics = {
  name: string
  weight: FontWeight
  size: number
  tracking?: number
}

export const OG_FONTS = {
  head: 'Alegreya',
  alt: 'Montserrat Alternates',
} as const

export const EXTENDED_SUFFIX = ' Ext'
const SUBSETS = ['latin', 'latin-ext'] as const
const FALLBACK_ADVANCE_EM = 0.5

const FONT_SPECS = [
  { name: OG_FONTS.head, packageName: 'alegreya', weight: 500, style: 'normal' },
  { name: OG_FONTS.head, packageName: 'alegreya', weight: 800, style: 'normal' },
  {
    name: OG_FONTS.alt,
    packageName: 'montserrat-alternates',
    weight: 500,
    style: 'italic',
  },
  {
    name: OG_FONTS.alt,
    packageName: 'montserrat-alternates',
    weight: 600,
    style: 'normal',
  },
  {
    name: OG_FONTS.alt,
    packageName: 'montserrat-alternates',
    weight: 600,
    style: 'italic',
  },
] as const satisfies FontSpec[]

const loadFace = async (spec: FontSpec, subset: string): Promise<FontFace> => {
  const data = await readFile(
    join(
      process.cwd(),
      'node_modules/@fontsource',
      spec.packageName,
      'files',
      `${spec.packageName}-${subset}-${String(spec.weight)}-${spec.style}.woff`,
    ),
  )
  const font = create(data)
  if (!('glyphForCodePoint' in font)) {
    throw new Error(`Font collection is not supported: ${spec.packageName}`)
  }
  return {
    name: subset === 'latin' ? spec.name : `${spec.name}${EXTENDED_SUFFIX}`,
    weight: spec.weight,
    style: spec.style,
    data,
    font,
  }
}

const facesPromise = Promise.all(
  FONT_SPECS.flatMap((spec) => SUBSETS.map(async (subset) => loadFace(spec, subset))),
)

export const loadFonts = async () => {
  const faces = await facesPromise
  return {
    satoriFonts: faces.map(({ name, weight, style, data }) => ({
      name,
      weight,
      style,
      data,
    })),
    measure: (text: string, { name, weight, size, tracking = 0 }: TextMetrics) => {
      const candidates = faces.filter(
        (face) =>
          face.name.startsWith(name) && face.weight === weight && face.style === 'normal',
      )
      return Array.from(text).reduce((width, char) => {
        const codePoint = char.codePointAt(0) ?? 0
        const face = candidates.find(({ font }) => font.hasGlyphForCodePoint(codePoint))
        const advance = face
          ? face.font.glyphForCodePoint(codePoint).advanceWidth / face.font.unitsPerEm
          : FALLBACK_ADVANCE_EM
        return width + (advance + tracking) * size
      }, 0)
    },
  }
}

export type OgFonts = Awaited<ReturnType<typeof loadFonts>>

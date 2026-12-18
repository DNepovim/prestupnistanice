import { Resvg } from '@resvg/resvg-js'
import { colord, extend } from 'colord'
import mixPlugin from 'colord/plugins/mix'
import satori from 'satori'
import sharp from 'sharp'

import { OG_HEIGHT, OG_WIDTH } from '@/utils/og/constants'
import { h, type OgElement } from '@/utils/og/element'
import { EXTENDED_SUFFIX, loadFonts, OG_FONTS, type OgFonts } from '@/utils/og/fonts'
import { prepareImage, type OgImage } from '@/utils/og/images'
import {
  PAPER_TILE_SIZE,
  paperTexture,
  registrationMark,
  TRAIN_ASPECT,
  trainImage,
} from '@/utils/og/ornaments'
import type { OgCard, OgVisual } from '@/utils/og/types'

extend([mixPlugin])

const JPEG_QUALITY = 88
const STRIPE_STEPS = [0, 11, 22, 33, 44, 56, 67, 78, 89, 100] as const
const REGISTRATION_SIZE = 34
const REGISTRATION_POSITIONS = [
  { left: 12, top: 32 },
  { right: 12, top: 32 },
  { left: 12, bottom: 12 },
  { right: 12, bottom: 12 },
] as const
const LABEL_WIDTH = OG_WIDTH - 64
const LABEL_PADDING_X = 70
const LABEL_GAP = 34
const LOGO_PADDING = 30
const LOGO_SIZES = { normal: 34, large: 54 } as const
const LOGO_NAME = 'Přestupní stanice'
const LOGO_ACCENT = 'estupn'
const PORTRAIT_SIZE = 112
const PORTRAIT_GAP = 26
const TITLE_SIZES = [76, 72, 68, 64] as const
const TITLE_SAFETY = 0.96
const TITLE_TRACKING = -0.02
const SPREAD_TOP = 58
const SPREAD_MAX_HEIGHT = 560
const SPREAD_MAX_WIDTH = 340
const SPREAD_COUNT = 3
const MOSAIC_HEIGHT = 340
const MOSAIC_WIDTH = 1100
const MOSAIC_GAP = 26
const INITIAL_SIZES = { 1: 560, 2: 470 } as const
const INITIAL_SIZE_LONG = 380
const SHADOW = '0 5px 22px rgba(0,0,0,0.3)'

const getFamily = (name: string) => `${name}, ${name}${EXTENDED_SUFFIX}`

const multiply = (first: string, second: string) => {
  const a = colord(first).toRgb()
  const b = colord(second).toRgb()
  return colord({
    r: (a.r * b.r) / 255,
    g: (a.g * b.g) / 255,
    b: (a.b * b.b) / 255,
  }).toHex()
}

const getTitleLines = (
  title: string,
  maxWidth: number,
  measure: (text: string) => number,
) => {
  const words = title.split(' ')
  const fits = (line: string) => measure(line) <= maxWidth
  if (fits(title)) {
    return [title]
  }
  const split = words
    .slice(1)
    .map((_, index) => [
      words.slice(0, index + 1).join(' '),
      words.slice(index + 1).join(' '),
    ])
    .filter((lines) => lines.every(fits))
    .toSorted((a, b) => Math.max(...a.map(measure)) - Math.max(...b.map(measure)))[0]
  if (split) {
    return split
  }
  return words.reduce<string[]>((lines, word) => {
    const last = lines.at(-1)
    return last !== undefined && fits(`${last} ${word}`)
      ? [...lines.slice(0, -1), `${last} ${word}`]
      : [...lines, word]
  }, [])
}

const fitTitle = (title: string, maxWidth: number, fonts: OgFonts) => {
  const measureAt = (size: number) => (text: string) =>
    fonts.measure(text, {
      name: OG_FONTS.head,
      weight: 800,
      size,
      tracking: TITLE_TRACKING,
    })
  const attempts = TITLE_SIZES.map((size) => ({
    size,
    lines: getTitleLines(title, maxWidth * TITLE_SAFETY, measureAt(size)),
  }))
  return (
    attempts.find(({ lines }) => lines.length <= 2) ??
    attempts[attempts.length - 1] ?? {
      size: 64,
      lines: [title],
    }
  )
}

const scaleToFit = (
  image: { width: number; height: number },
  maxWidth: number,
  maxHeight: number,
) => {
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height)
  return {
    width: Math.round(image.width * scale),
    height: Math.round(image.height * scale),
  }
}

const getStripe = (card: OgCard) =>
  h(
    'div',
    {
      style: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: OG_WIDTH,
        height: 20,
        display: 'flex',
      },
    },
    ...STRIPE_STEPS.map((step) =>
      h('div', {
        style: {
          width: OG_WIDTH / STRIPE_STEPS.length,
          height: 20,
          backgroundColor: colord(card.firstColor)
            .mix(card.secondColor, step / 100)
            .toHex(),
        },
      }),
    ),
  )

const getFrame = () =>
  h('div', {
    style: {
      position: 'absolute',
      left: 26,
      top: 46,
      right: 26,
      bottom: 26,
      border: '6px solid #fff',
      boxShadow: '0 0 0 1px rgba(0,0,0,0.12)',
    },
  })

const getRegistrationMarks = () =>
  REGISTRATION_POSITIONS.map((position) =>
    h('img', {
      src: registrationMark,
      width: REGISTRATION_SIZE,
      height: REGISTRATION_SIZE,
      style: { position: 'absolute', ...position },
    }),
  )

const getInitialMedia = (card: OgCard, text: string) => {
  const length = Array.from(text).length
  const size =
    length === 1 ? INITIAL_SIZES[1] : length === 2 ? INITIAL_SIZES[2] : INITIAL_SIZE_LONG
  const base = {
    position: 'absolute',
    display: 'flex',
    top: 0,
    fontFamily: getFamily(OG_FONTS.head),
    fontWeight: 800,
    fontSize: size,
    lineHeight: 1,
    letterSpacing: `${String(Math.round(size * -0.03))}px`,
    whiteSpace: 'nowrap',
  } as const
  const light = colord(card.firstColor).mix('#ffffff', 0.55).toHex()
  return [
    h(
      'div',
      {
        style: { ...base, left: 68, top: -14, color: multiply(light, card.secondColor) },
      },
      text,
    ),
    h(
      'div',
      {
        style: { ...base, left: 90, color: multiply(card.firstColor, card.secondColor) },
      },
      text,
    ),
    h(
      'div',
      {
        style: {
          ...base,
          left: 106,
          top: 14,
          color: 'transparent',
          WebkitTextStroke: '3px #000',
        },
      },
      text,
    ),
  ]
}

const getSpreadMedia = async (image: Parameters<typeof prepareImage>[0]) => {
  const size = scaleToFit(image, SPREAD_MAX_WIDTH, SPREAD_MAX_HEIGHT)
  const prepared = await prepareImage(image, size)
  return h(
    'div',
    {
      style: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        paddingTop: SPREAD_TOP,
        gap: 22,
      },
    },
    ...Array.from({ length: SPREAD_COUNT }, () =>
      h(
        'div',
        { style: { display: 'flex', boxShadow: SHADOW } },
        h('img', { src: prepared.src, width: prepared.width, height: prepared.height }),
      ),
    ),
  )
}

const getMosaicMedia = async (
  images: Extract<OgVisual, { kind: 'mosaic' }>['images'],
  grayscale: boolean,
) => {
  const ratios = images.map((image) => (grayscale ? 1 : image.width / image.height))
  const gaps = MOSAIC_GAP * (images.length - 1)
  const height = Math.min(
    MOSAIC_HEIGHT,
    (MOSAIC_WIDTH - gaps) / ratios.reduce((sum, ratio) => sum + ratio, 0),
  )
  const prepared = await Promise.all(
    images.map(async (image, index) =>
      prepareImage(image, {
        width: Math.round(height * (ratios[index] ?? 1)),
        height: Math.round(height),
        grayscale,
      }),
    ),
  )
  return h(
    'div',
    {
      style: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 180,
        gap: MOSAIC_GAP,
      },
    },
    ...prepared.map((image) =>
      h(
        'div',
        { style: { display: 'flex', boxShadow: SHADOW } },
        h('img', { src: image.src, width: image.width, height: image.height }),
      ),
    ),
  )
}

const getFullMedia = (image: OgImage) =>
  h('img', {
    src: image.src,
    width: OG_WIDTH,
    height: OG_HEIGHT,
    style: { position: 'absolute', left: 0, top: 0 },
  })

const getMedia = async (card: OgCard): Promise<OgElement[]> => {
  const { visual } = card
  if (visual.kind === 'initial') {
    return getInitialMedia(card, visual.text)
  }
  if (visual.kind === 'spread') {
    return [await getSpreadMedia(visual.image)]
  }
  if (visual.kind === 'mosaic') {
    return visual.images.length > 0
      ? [await getMosaicMedia(visual.images, visual.grayscale)]
      : getInitialMedia(card, Array.from(card.title)[0] ?? '')
  }
  return [
    getFullMedia(
      await prepareImage(visual.image, { width: OG_WIDTH, height: OG_HEIGHT }),
    ),
  ]
}

const getLogo = (large: boolean, fonts: OgFonts) => {
  const size = LOGO_SIZES[large ? 'large' : 'normal']
  const measure = (text: string) =>
    fonts.measure(text, { name: OG_FONTS.head, weight: 500, size })
  const nameWidth = Math.round(measure(LOGO_NAME))
  const textStyle = {
    display: 'flex',
    fontFamily: getFamily(OG_FONTS.head),
    fontWeight: 500,
    fontSize: size,
    lineHeight: 1,
    color: '#000',
  } as const
  const node = h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'column',
        borderLeft: '1px dashed rgba(138,143,152,0.8)',
        paddingLeft: LOGO_PADDING,
      },
    },
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'row', whiteSpace: 'nowrap' } },
      h('div', { style: textStyle }, 'Př'),
      h(
        'div',
        { style: { ...textStyle, position: 'relative' } },
        h(
          'div',
          {
            style: {
              position: 'absolute',
              left: 0,
              right: 0,
              top: size * 0.12,
              display: 'flex',
              justifyContent: 'center',
              fontFamily: getFamily(OG_FONTS.alt),
              fontWeight: 600,
              fontSize: size * 0.26,
              lineHeight: 1,
              letterSpacing: `${String(size * 0.26 * 0.07)}px`,
              textTransform: 'uppercase',
              color: '#000',
            },
          },
          'nakladatelství',
        ),
        LOGO_ACCENT,
      ),
      h('div', { style: textStyle }, 'í stanice'),
    ),
    h('img', {
      src: trainImage,
      width: nameWidth,
      height: Math.round(nameWidth * TRAIN_ASPECT),
      style: { marginTop: -size * 0.2 },
    }),
  )
  return { node, width: nameWidth + LOGO_PADDING + 1 }
}

const getLabel = async (card: OgCard, fonts: OgFonts) => {
  const logo = getLogo(card.largeLogo === true, fonts)
  const portrait = card.portrait
    ? await prepareImage(card.portrait, {
        width: PORTRAIT_SIZE * 2,
        height: PORTRAIT_SIZE * 2,
      })
    : undefined
  const textWidth =
    LABEL_WIDTH -
    LABEL_PADDING_X -
    logo.width -
    LABEL_GAP -
    (portrait ? PORTRAIT_SIZE + PORTRAIT_GAP : 0)
  const title = fitTitle(card.title, textWidth, fonts)
  const clipped = {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    textTransform: 'uppercase',
    fontFamily: getFamily(OG_FONTS.alt),
    color: '#000',
  } as const
  const text = h(
    'div',
    { style: { display: 'flex', flexDirection: 'column', width: textWidth } },
    h(
      'div',
      {
        style: {
          ...clipped,
          display: 'block',
          fontWeight: 600,
          fontSize: 17,
          lineHeight: 1.2,
          letterSpacing: '1.7px',
          marginBottom: 10,
        },
      },
      card.kicker,
    ),
    ...title.lines.map((line) =>
      h(
        'div',
        {
          style: {
            display: 'flex',
            fontFamily: getFamily(OG_FONTS.head),
            fontWeight: 800,
            fontSize: title.size,
            lineHeight: 1.04,
            letterSpacing: `${String(Math.round(title.size * TITLE_TRACKING * 10) / 10)}px`,
            whiteSpace: 'nowrap',
            color: '#000',
          },
        },
        line,
      ),
    ),
    ...(card.subtitle
      ? [
          h(
            'div',
            {
              style: {
                ...clipped,
                display: 'block',
                fontStyle: 'italic',
                fontWeight: 600,
                fontSize: 21,
                lineHeight: 1.25,
                letterSpacing: '1.47px',
                marginTop: 12,
              },
            },
            card.subtitle,
          ),
        ]
      : []),
  )
  return h(
    'div',
    {
      style: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'flex-end',
        width: LABEL_WIDTH - LABEL_PADDING_X,
        gap: LABEL_GAP,
        paddingTop: 24,
        paddingRight: 34,
        paddingBottom: 26,
        paddingLeft: 36,
        backgroundColor: '#fff',
        backgroundImage: `url(${await paperTexture})`,
        backgroundSize: `${String(PAPER_TILE_SIZE)}px ${String(PAPER_TILE_SIZE)}px`,
        backgroundRepeat: 'repeat',
      },
    },
    h(
      'div',
      {
        style: { display: 'flex', flexDirection: 'row', alignItems: 'flex-end', flex: 1 },
      },
      ...(portrait
        ? [
            h('img', {
              src: portrait.src,
              width: PORTRAIT_SIZE,
              height: PORTRAIT_SIZE,
              style: { borderRadius: PORTRAIT_SIZE / 2, marginRight: PORTRAIT_GAP },
            }),
          ]
        : []),
      text,
    ),
    logo.node,
  )
}

const getClaim = (claim: string) =>
  h(
    'div',
    {
      style: {
        display: 'block',
        maxWidth: 560,
        marginRight: 16,
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 16,
        paddingRight: 16,
        backgroundColor: 'rgba(0,0,0,0.62)',
        color: '#fff',
        textAlign: 'right',
        fontFamily: getFamily(OG_FONTS.alt),
        fontStyle: 'italic',
        fontWeight: 500,
        fontSize: 22,
        lineHeight: 1.5,
        lineClamp: 3,
      },
    },
    claim,
  )

const getTree = async (card: OgCard, fonts: OgFonts) =>
  h(
    'div',
    {
      style: {
        position: 'relative',
        display: 'flex',
        width: OG_WIDTH,
        height: OG_HEIGHT,
        backgroundColor: card.secondColor,
        overflow: 'hidden',
      },
    },
    ...(await getMedia(card)),
    getStripe(card),
    getFrame(),
    ...getRegistrationMarks(),
    h(
      'div',
      {
        style: {
          position: 'absolute',
          left: 32,
          width: LABEL_WIDTH,
          bottom: 32,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 16,
        },
      },
      ...(card.claim ? [getClaim(card.claim)] : []),
      await getLabel(card, fonts),
    ),
  )

export const renderOgCard = async (card: OgCard) => {
  const fonts = await loadFonts()
  const svg = await satori(await getTree(card, fonts), {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: fonts.satoriFonts,
  })
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } })
    .render()
    .asPng()
  return sharp(png).jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toBuffer()
}

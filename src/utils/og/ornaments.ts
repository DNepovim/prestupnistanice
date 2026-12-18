import { Resvg } from '@resvg/resvg-js'
import sharp from 'sharp'

import train from '@/assets/logo/train/clean/logo-train-assembled-clean.svg?raw'
import { toJpegDataUri, toSvgDataUri } from '@/utils/og/images'
import { getTrainSvgParts } from '@/utils/trainSvg'

export const PAPER_TILE_SIZE = 600
export const TRAIN_ASPECT = 23 / 632.643

const PAPER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(PAPER_TILE_SIZE)}" height="${String(PAPER_TILE_SIZE)}"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.45 0 0 0 0 0.38 0 0 0 0 0.28 0 0 0 0.09 0"/></filter><filter id="fibre"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.6 0 0 0 0 0.5 0 0 0 0 0.35 0 0 0 0.07 0"/></filter><rect width="100%" height="100%" fill="#fff"/><rect width="100%" height="100%" filter="url(#grain)"/><rect width="100%" height="100%" filter="url(#fibre)"/></svg>`

const REGISTRATION_SHAPES =
  '<circle cx="2" cy="2" r="0.95"/><circle cx="2" cy="2" r="0.38"/><path d="M0 2H4M2 0V4"/>'

const REGISTRATION_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4" fill="none"><g stroke="rgba(0,0,0,0.55)" stroke-width="0.32">${REGISTRATION_SHAPES}</g><g stroke="#fff" stroke-width="0.14">${REGISTRATION_SHAPES}</g></svg>`

const getTrainSvg = () => {
  const { viewBox, body, fade, fadeMaskId } = getTrainSvgParts(train)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox ?? ''}" color="#000">${fade}<g mask="url(#${fadeMaskId})">${body}</g></svg>`
}

const renderPaper = async () => {
  const png = new Resvg(PAPER_SVG).render().asPng()
  return toJpegDataUri(await sharp(png).jpeg({ quality: 85 }).toBuffer())
}

export const paperTexture = renderPaper()

export const registrationMark = toSvgDataUri(REGISTRATION_SVG)

export const trainImage = toSvgDataUri(getTrainSvg())

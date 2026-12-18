const FADE_MASK_ID = 'train-fade'
const FADE_GRADIENT_ID = 'train-fade-gradient'
const FADE_END_OFFSET = 0.55

export const getTrainSvgParts = (source: string) => {
  const viewBox = /viewBox="([^"]+)"/.exec(source)?.[1]
  const body = source
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replaceAll('#000', 'currentColor')
  const viewBoxWidth = Number(viewBox?.split(' ')[2] ?? 0)
  const fadeRegion = `x="-40" y="-60" width="${String(viewBoxWidth + 80)}" height="140"`
  const fade = `<mask id="${FADE_MASK_ID}" maskUnits="userSpaceOnUse" ${fadeRegion}><linearGradient id="${FADE_GRADIENT_ID}" gradientUnits="userSpaceOnUse" x1="0" x2="${String(viewBoxWidth)}" y1="0" y2="0"><stop offset="0" stop-color="black"/><stop offset="${String(FADE_END_OFFSET)}" stop-color="white"/></linearGradient><rect ${fadeRegion} fill="url(#${FADE_GRADIENT_ID})"/></mask>`
  return { viewBox, body, fade, fadeMaskId: FADE_MASK_ID }
}

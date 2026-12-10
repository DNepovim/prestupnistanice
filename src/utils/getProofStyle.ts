import type { CollectionEntry } from 'astro:content'

import { FALLBACK_COLOR_FIRST, FALLBACK_COLOR_SECOND } from '@/consts'
import { getReadableTextColor } from '@/utils/getReadableTextColor'

type ProofBook = Pick<CollectionEntry<'book'>['data'], 'color' | 'bgColor' | 'cover'>

export const getProofStyle = ({ color, bgColor, cover }: ProofBook) => {
  const panelColor = color ?? FALLBACK_COLOR_FIRST
  const sheetColor = bgColor ?? FALLBACK_COLOR_SECOND
  return [
    `--proof-panel:${panelColor}`,
    `--proof-sheet:${sheetColor}`,
    `--proof-on-panel:${getReadableTextColor(panelColor)}`,
    `--proof-on-sheet:${getReadableTextColor(sheetColor)}`,
    `--ar:${String(cover.width / cover.height)}`,
  ].join(';')
}

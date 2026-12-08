import { colord, extend } from 'colord'
import a11yPlugin from 'colord/plugins/a11y'

extend([a11yPlugin])

const TEXT_COLORS = {
  black: '#000000',
  white: '#ffffff',
} as const

type ReadableTextColor = keyof typeof TEXT_COLORS

export const getReadableTextColor = (background: string): ReadableTextColor => {
  const color = colord(background)
  return color.contrast(TEXT_COLORS.black) >= color.contrast(TEXT_COLORS.white)
    ? 'black'
    : 'white'
}

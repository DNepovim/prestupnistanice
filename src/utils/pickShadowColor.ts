import { colord, extend } from 'colord'
import a11yPlugin from 'colord/plugins/a11y'

extend([a11yPlugin])

const MIN_CONTRAST_ON_PAPER = 2.4

export const pickShadowColor = (preferred: string, fallback: string) =>
  colord(preferred).contrast('#ffffff') >= MIN_CONTRAST_ON_PAPER ? preferred : fallback

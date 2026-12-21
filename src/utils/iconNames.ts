export const ICON_NAMES = [
  'arrow-right-bold',
  'heart',
  'list',
  'magnifying-glass',
  'magnifying-glass-plus',
  'map-pin',
  'map-pin-fill',
  'minus',
  'plus',
  'shopping-cart',
  'trash',
  'x',
] as const

export type IconName = (typeof ICON_NAMES)[number]

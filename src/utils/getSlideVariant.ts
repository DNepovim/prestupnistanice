type SlideBook = {
  coverTop?: unknown
  isUpcoming?: boolean
  isJustReleased?: boolean
}

type SlideVariant = 'photo' | 'released' | 'proof'

export const getSlideVariant = ({
  coverTop,
  isUpcoming,
  isJustReleased,
}: SlideBook): SlideVariant => {
  if (coverTop !== undefined) return 'photo'
  return isJustReleased === true && isUpcoming !== true ? 'released' : 'proof'
}

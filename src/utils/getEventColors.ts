import { FALLBACK_COLOR_FIRST, FALLBACK_COLOR_SECOND } from '@/consts'

type BookColors = {
  color?: string
  bgColor?: string
}

export const getEventColors = (book?: BookColors) => ({
  firstColor: book?.color ?? FALLBACK_COLOR_FIRST,
  secondColor: book?.bgColor ?? FALLBACK_COLOR_SECOND,
})

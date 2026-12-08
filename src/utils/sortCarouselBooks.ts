import { isDefined } from 'narrowland'

type CarouselSortable = {
  data: {
    order: number
    carouselOrder?: number
  }
}

const compareCarouselBooks = (a: CarouselSortable, b: CarouselSortable) => {
  const byOrderDescending = b.data.order - a.data.order
  const { carouselOrder: aCarouselOrder } = a.data
  const { carouselOrder: bCarouselOrder } = b.data

  if (isDefined(aCarouselOrder) && isDefined(bCarouselOrder)) {
    return aCarouselOrder - bCarouselOrder || byOrderDescending
  }
  if (isDefined(aCarouselOrder)) {
    return -1
  }
  if (isDefined(bCarouselOrder)) {
    return 1
  }
  return byOrderDescending
}

export const sortCarouselBooks = <T extends CarouselSortable>(books: readonly T[]) =>
  books.toSorted(compareCarouselBooks)

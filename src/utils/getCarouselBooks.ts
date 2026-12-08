import { isDefined } from 'narrowland'

type Book = {
  data: {
    order: number
    carouselOrder?: number
  }
}

export const getCarouselBooks = <T extends Book>(books: readonly T[]) =>
  books
    .flatMap((book) =>
      isDefined(book.data.carouselOrder)
        ? [{ book, carouselOrder: book.data.carouselOrder }]
        : [],
    )
    .toSorted(
      (a, b) =>
        a.carouselOrder - b.carouselOrder || b.book.data.order - a.book.data.order,
    )
    .map(({ book }) => book)

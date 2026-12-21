export type SampleViewPage = {
  src: string
  largeSrc: string
  width: number
  height: number
}

export type TurnDirection = 'next' | 'prev'

export const TURN_DELTA = { next: 1, prev: -1 } as const satisfies Record<
  TurnDirection,
  number
>

export const getMaxSpread = (pageCount: number, shift: number) =>
  Math.max(0, Math.floor((pageCount - shift) / 2))

export const getSpreadOfPage = (pageIndex: number, shift: number, maxSpread: number) =>
  Math.min(maxSpread, Math.max(0, Math.floor((pageIndex + 1 - shift) / 2)))

export const getFirstPageOfSpread = (spread: number, shift: number) =>
  Math.max(0, spread * 2 - 1 + shift)

export const getSpreadPageIndexes = (spread: number, shift: number) => ({
  left: spread * 2 - 1 + shift,
  right: spread * 2 + shift,
})

export const describeVisiblePages = (indexes: number[], pageCount: number) => {
  const numbers = indexes
    .filter((index) => index >= 0 && index < pageCount)
    .map((index) => index + 1)
  const first = numbers[0]
  const last = numbers[numbers.length - 1]
  if (first === undefined || last === undefined) {
    return ''
  }
  return first === last
    ? `strana ${String(first)} z ${String(pageCount)}`
    : `strany ${String(first)}–${String(last)} z ${String(pageCount)}`
}

export const isSingleLayoutPreferred = (width: number, height: number, ratio: number) => {
  if (width <= 0 || height <= 0) {
    return false
  }
  const spreadHeight = Math.min(height, width / (ratio * 2))
  const singleHeight = Math.min(height, width / ratio)
  return spreadHeight < singleHeight * 0.7
}

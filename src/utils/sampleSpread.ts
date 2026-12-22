export type SampleViewPage = {
  src: string
  largeSrc: string
  width: number
  height: number
  number?: number
}

export type SampleSlot = SampleViewPage | undefined

export const buildSlots = (
  cover: SampleViewPage,
  pages: SampleViewPage[],
  startsWithSpread: boolean,
): SampleSlot[] => {
  const inner = startsWithSpread ? pages : [undefined, ...pages]
  return [cover, ...inner, ...(inner.length % 2 === 0 ? [] : [undefined]), undefined]
}

export const describeVisiblePages = (visible: SampleSlot[], pageCount: number) => {
  const numbers = visible.flatMap((slot) =>
    slot?.number === undefined ? [] : [slot.number],
  )
  const first = numbers[0]
  const last = numbers[numbers.length - 1]
  if (first === undefined || last === undefined) {
    return visible.some((slot) => slot) ? 'obálka knihy' : 'prázdná strana'
  }
  return first === last
    ? `strana ${String(first)} z ${String(pageCount)}`
    : `strany ${String(first)}–${String(last)} z ${String(pageCount)}`
}

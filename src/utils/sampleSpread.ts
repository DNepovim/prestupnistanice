export type SampleViewPage = {
  src: string
  largeSrc: string
  width: number
  height: number
  number?: number
}

export type SampleSlot = SampleViewPage | undefined

export type TurnDirection = 'next' | 'prev'

export const TURN_DELTA = { next: 1, prev: -1 } as const satisfies Record<
  TurnDirection,
  number
>

export const buildSlots = (
  cover: SampleViewPage,
  pages: SampleViewPage[],
  startsWithSpread: boolean,
): SampleSlot[] => {
  const slots = [undefined, cover, ...(startsWithSpread ? [] : [undefined]), ...pages]
  return slots.length % 2 === 0 ? slots : [...slots, undefined]
}

export const getRealSlotIndexes = (slots: SampleSlot[]) =>
  slots.flatMap((slot, index) => (slot ? [index] : []))

export const getSpreadOfSlot = (slotIndex: number) => Math.floor(slotIndex / 2)

export const getFirstRealSlotOfSpread = (slots: SampleSlot[], spread: number) =>
  slots[spread * 2] ? spread * 2 : spread * 2 + 1

export const getSingleIndex = (reals: number[], slotIndex: number) => {
  const found = reals.findIndex((index) => index >= slotIndex)
  return found === -1 ? Math.max(0, reals.length - 1) : found
}

export const describeVisiblePages = (visible: SampleSlot[], pageCount: number) => {
  const numbers = visible.flatMap((slot) =>
    slot?.number === undefined ? [] : [slot.number],
  )
  const first = numbers[0]
  const last = numbers[numbers.length - 1]
  if (first === undefined || last === undefined) {
    return 'obálka knihy'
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
  return spreadHeight < singleHeight * 0.55
}

export const getEdgeFraction = (
  direction: TurnDirection,
  startX: number,
  x: number,
  travel: number,
) => {
  const raw =
    direction === 'next'
      ? 1 - (2 * (startX - x)) / travel
      : -1 + (2 * (x - startX)) / travel
  return Math.min(1, Math.max(-1, raw))
}

export const getAngleOfFraction = (fraction: number) =>
  -(Math.acos(fraction) * 180) / Math.PI

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

import { DURATION_SMALL_MS, EASE_HOVER } from '@/utils/motion'

const CHARACTER_DELAY_MS = 40
const SLIDE_DURATION_MS = DURATION_SMALL_MS
const MIN_SLIDE_PX = 0.5

type Frame = {
  text: string
  sizer: string
}

type LabelElements = {
  text: HTMLElement
  sizer: HTMLElement
}

const getElements = (): LabelElements | undefined => {
  const text = document.querySelector<HTMLElement>(
    '[data-swap="label"] [data-label-text]',
  )
  const sizer = document.querySelector<HTMLElement>(
    '[data-swap="label"] [data-label-sizer]',
  )
  return text && sizer ? { text, sizer } : undefined
}

const getKeptPrefix = (from: string, to: string) => {
  const limit = Math.min(from.length, to.length)
  const common = Array.from({ length: limit }, (_, index) => index).findIndex(
    (index) => from.charAt(index) !== to.charAt(index),
  )
  const shared = from.slice(0, common === -1 ? limit : common)
  return shared.slice(0, shared.lastIndexOf(' ') + 1)
}

const getFrames = (from: string, to: string): Frame[] => {
  const prefix = getKeptPrefix(from, to)
  const erasing = Array.from({ length: from.length - prefix.length }, (_, index) => ({
    text: from.slice(0, from.length - 1 - index),
    sizer: from,
  }))
  const typing = Array.from({ length: to.length - prefix.length }, (_, index) => ({
    text: to.slice(0, prefix.length + index + 1),
    sizer: to,
  }))
  return [...erasing, ...typing]
}

const slideFrom = (element: HTMLElement, offset: number) => {
  element.style.transition = 'none'
  element.style.transform = `translateX(${String(offset)}px)`
  element.getBoundingClientRect()
  element.style.transition = `transform ${String(SLIDE_DURATION_MS)}ms ${EASE_HOVER}`
  element.style.transform = ''
}

const show = ({ text, sizer }: LabelElements, frame: Frame) => {
  const before = text.getBoundingClientRect().left
  text.textContent = frame.text
  if (sizer.textContent !== frame.sizer) {
    sizer.textContent = frame.sizer
    const offset = before - text.getBoundingClientRect().left
    if (Math.abs(offset) > MIN_SLIDE_PX) {
      slideFrom(text, offset)
    }
  }
}

let previousText: string | undefined
let timer: ReturnType<typeof setTimeout> | undefined

const play = (elements: LabelElements, frames: Frame[]) => {
  const [frame, ...rest] = frames
  if (frame === undefined) {
    return
  }
  show(elements, frame)
  timer = setTimeout(() => {
    play(elements, rest)
  }, CHARACTER_DELAY_MS)
}

const sync = (shouldAnimate: boolean) => {
  clearTimeout(timer)
  const elements = getElements()
  const text = elements?.text.textContent.trim()
  const from = previousText
  previousText = text
  const canAnimate =
    shouldAnimate && !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (
    elements &&
    text !== undefined &&
    from !== undefined &&
    from !== text &&
    canAnimate
  ) {
    elements.text.textContent = from
    elements.sizer.textContent = from
    play(elements, getFrames(from, text))
  }
}

sync(false)
document.addEventListener('astro:after-swap', () => {
  sync(true)
})

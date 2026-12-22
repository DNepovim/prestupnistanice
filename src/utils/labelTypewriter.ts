const CHARACTER_DELAY_MS = 40

const getTextElement = () =>
  document.querySelector<HTMLElement>('[data-swap="label"] [data-label-text]')

const getKeptPrefix = (from: string, to: string) => {
  const limit = Math.min(from.length, to.length)
  const common = Array.from({ length: limit }, (_, index) => index).findIndex(
    (index) => from.charAt(index) !== to.charAt(index),
  )
  const shared = from.slice(0, common === -1 ? limit : common)
  return shared.slice(0, shared.lastIndexOf(' ') + 1)
}

const getFrames = (from: string, to: string) => {
  const prefix = getKeptPrefix(from, to)
  const erasing = Array.from({ length: from.length - prefix.length }, (_, index) =>
    from.slice(0, from.length - 1 - index),
  )
  const typing = Array.from({ length: to.length - prefix.length }, (_, index) =>
    to.slice(0, prefix.length + index + 1),
  )
  return [...erasing, ...typing]
}

let previousText: string | undefined
let timer: ReturnType<typeof setTimeout> | undefined

const play = (element: HTMLElement, frames: string[]) => {
  const [frame, ...rest] = frames
  if (frame === undefined) {
    return
  }
  element.textContent = frame
  timer = setTimeout(() => {
    play(element, rest)
  }, CHARACTER_DELAY_MS)
}

const sync = (shouldAnimate: boolean) => {
  clearTimeout(timer)
  const element = getTextElement()
  const text = element?.textContent.trim()
  const from = previousText
  previousText = text ?? undefined
  const canAnimate =
    shouldAnimate && !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (
    element &&
    text !== undefined &&
    from !== undefined &&
    from !== text &&
    canAnimate
  ) {
    element.textContent = from
    play(element, getFrames(from, text))
  }
}

sync(false)
document.addEventListener('astro:after-swap', () => {
  sync(true)
})

import type { EmblaCarouselType } from 'embla-carousel'

const CURL_EDGE_SCALE = 0.9
const CURL_PERSPECTIVE_PX = 800
const CURL_SHADE = 0.25
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
const LOOP_SHIFT = /translate3d\(\s*(-?[\d.]+)px/

type Curl = { amount: string; origin: string; direction: string }

const clamp = (value: number) => Math.min(1, Math.max(0, value))

const getLoopShift = (slide: HTMLElement) => {
  const match = LOOP_SHIFT.exec(slide.style.transform)
  return match?.[1] ? Number(match[1]) : 0
}

const getAngleDeg = (width: number) =>
  (Math.asin(
    Math.min(1, (CURL_PERSPECTIVE_PX * (1 / CURL_EDGE_SCALE - 1)) / Math.max(1, width)),
  ) *
    180) /
  Math.PI

export function setupCurl(embla: EmblaCarouselType, viewport: HTMLElement) {
  const reducedMotion = window.matchMedia(REDUCED_MOTION)
  const applied = new WeakMap<HTMLElement, Curl | null>()
  const container = embla.containerNode()
  const state = { slides: embla.slideNodes() }

  viewport.style.setProperty('--curl-shade', String(CURL_SHADE))

  const apply = (slide: HTMLElement, next: Curl | null) => {
    const previous = applied.get(slide) ?? null
    if (
      previous?.amount === next?.amount &&
      previous?.origin === next?.origin &&
      previous?.direction === next?.direction
    )
      return
    applied.set(slide, next)
    if (!next) {
      delete slide.dataset.curled
      slide.style.removeProperty('--curl')
      slide.style.removeProperty('--curl-abs')
      slide.style.removeProperty('--curl-origin')
      slide.style.removeProperty('--curl-direction')
      return
    }
    slide.dataset.curled = ''
    slide.style.setProperty('--curl', next.amount)
    slide.style.setProperty('--curl-abs', String(Math.abs(Number(next.amount))))
    slide.style.setProperty('--curl-origin', next.origin)
    slide.style.setProperty('--curl-direction', next.direction)
  }

  const clear = () => {
    state.slides.forEach((slide) => {
      apply(slide, null)
    })
    viewport.style.removeProperty('--curl-angle')
    container.style.removeProperty('perspective')
    container.style.removeProperty('perspective-origin')
  }

  const update = () => {
    const first = state.slides[0]
    if (reducedMotion.matches || !first) {
      clear()
      return
    }
    const bounds = viewport.getBoundingClientRect()
    const track = container.getBoundingClientRect()
    const step = first.offsetWidth
    const center = bounds.left + bounds.width / 2

    const next = state.slides.map((slide) => {
      const left =
        track.left + slide.offsetLeft - container.offsetLeft + getLoopShift(slide)
      const offset = left + step / 2 - center
      const amount = clamp(Math.abs(offset) / step)
      const side = offset > 0 ? 1 : -1
      const isVisible = left + step > bounds.left && left < bounds.right
      const origin = getLoopShift(slide) + (side === 1 ? 0 : step)
      return {
        slide,
        curl:
          isVisible && amount > 0 && step > 0
            ? {
                amount: (side * amount).toFixed(3),
                origin: `${origin.toFixed(1)}px`,
                direction: side === 1 ? '90deg' : '270deg',
              }
            : null,
      }
    })

    viewport.style.setProperty('--curl-angle', `${getAngleDeg(step).toFixed(2)}deg`)
    container.style.perspective = `${String(CURL_PERSPECTIVE_PX)}px`
    container.style.perspectiveOrigin = `${(center - track.left).toFixed(1)}px 50%`
    next.forEach(({ slide, curl }) => {
      apply(slide, curl)
    })
  }

  const reinit = () => {
    state.slides = embla.slideNodes()
    update()
  }

  const onDestroy = () => {
    reducedMotion.removeEventListener('change', update)
    clear()
  }

  reducedMotion.addEventListener('change', update)
  embla
    .on('scroll', update)
    .on('reInit', reinit)
    .on('resize', update)
    .on('destroy', onDestroy)
  update()
}

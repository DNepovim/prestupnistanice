import type { PageFlip, PageFlipPoint } from 'page-flip/dist/js/page-flip.module.js'

import { DURATION_SMALL_MS, easeHover } from '@/utils/motion'

const HOVER_INTENT_MS = 120
const CURL_MS = DURATION_SMALL_MS
const RELEASE_MS = DURATION_SMALL_MS
const CURL_FRAMES = 36
const CORNER_PX = 50
const ZONE_DIVISOR = 5

type Phase = 'idle' | 'curling' | 'curled' | 'releasing'

const lerp = (from: PageFlipPoint, to: PageFlipPoint, t: number): PageFlipPoint => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
})

export const createCornerCurl = (instance: PageFlip, element: HTMLElement) => {
  const controller = instance.getFlipController()
  const render = instance.getRender()
  let phase: Phase = 'idle'
  let timer: ReturnType<typeof setTimeout> | undefined
  let corner: { rest: PageFlipPoint; curled: PageFlipPoint } | undefined

  const toBookPosition = (event: PointerEvent): PageFlipPoint | undefined => {
    const block = element.querySelector('.stf__block')
    if (!block) {
      return undefined
    }
    const rect = block.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const isInZone = (position: PageFlipPoint) => {
    const bounds = instance.getBoundsRect()
    const distance = Math.hypot(bounds.pageWidth, bounds.height) / ZONE_DIVISOR
    const book = render.convertToBook(position)
    return (
      book.x > 0 &&
      book.y > 0 &&
      book.x < bounds.width &&
      book.y < bounds.height &&
      (book.x < distance || book.x > bounds.width - distance) &&
      (book.y < distance || book.y > bounds.height - distance)
    )
  }

  const play = (
    from: PageFlipPoint,
    to: PageFlipPoint,
    duration: number,
    onEnd: () => void,
  ) => {
    const frames = Array.from({ length: CURL_FRAMES + 1 }, (_, step) => () => {
      controller.do(lerp(from, to, easeHover(step / CURL_FRAMES)))
    })
    render.startAnimation(frames, duration, onEnd)
  }

  const curl = (position: PageFlipPoint) => {
    if (phase !== 'idle' || instance.getState() !== 'read') {
      return
    }
    controller.showCorner(position)
    const calculation = controller.getCalculation()
    if (!calculation) {
      return
    }
    const bounds = instance.getBoundsRect()
    const isBottom = calculation.getCorner() === 'bottom'
    corner = {
      rest: { x: bounds.pageWidth - 1, y: isBottom ? bounds.height - 1 : 1 },
      curled: {
        x: bounds.pageWidth - CORNER_PX,
        y: isBottom ? bounds.height - CORNER_PX : CORNER_PX,
      },
    }
    phase = 'curling'
    play(corner.rest, corner.curled, CURL_MS, () => {
      phase = 'curled'
    })
  }

  const release = () => {
    if (!corner || (phase !== 'curled' && phase !== 'curling')) {
      return
    }
    phase = 'releasing'
    play(corner.curled, corner.rest, RELEASE_MS, () => {
      render.setBottomPage(null)
      render.setFlippingPage(null)
      render.clearShadow()
      controller.setState('read')
      controller.reset()
      phase = 'idle'
    })
  }

  const clearTimer = () => {
    clearTimeout(timer)
    timer = undefined
  }

  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.buttons !== 0) {
      return
    }
    const position = toBookPosition(event)
    const inZone = position ? isInZone(position) : false
    if (!inZone) {
      clearTimer()
      release()
      return
    }
    if (phase === 'idle' && timer === undefined && position) {
      timer = setTimeout(() => {
        timer = undefined
        curl(position)
      }, HOVER_INTENT_MS)
    }
  }

  const cancel = () => {
    clearTimer()
    if (phase === 'curling' || phase === 'curled' || phase === 'releasing') {
      render.finishAnimation()
      phase = 'idle'
    }
  }

  return {
    onMove,
    onLeave: () => {
      clearTimer()
      release()
    },
    cancel,
  }
}

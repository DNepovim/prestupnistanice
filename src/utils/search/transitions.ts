import { prefersReducedMotion } from 'svelte/motion'
import type { TransitionConfig } from 'svelte/transition'

import { DURATION_HOVER_MS, DURATION_SMALL_MS, easeOut } from '@/utils/motion'

const MODAL_OUT_MS = DURATION_SMALL_MS
const ROW_IN_MS = DURATION_SMALL_MS
const ROW_OUT_MS = DURATION_HOVER_MS
const ROW_STAGGER_MS = 25
const ROW_STAGGER_LIMIT = 8
const ROW_SHIFT_REM = 0.5

const fadeShift = (shiftRem: number) => (t: number) =>
  `opacity: ${String(t)}; transform: translateY(${String((1 - t) * shiftRem)}rem)`

export const modalOut = (): TransitionConfig =>
  prefersReducedMotion.current
    ? { duration: 0 }
    : { duration: MODAL_OUT_MS, easing: easeOut, css: fadeShift(ROW_SHIFT_REM) }

export const rowIn = (_node: Element, position: number): TransitionConfig =>
  prefersReducedMotion.current
    ? { duration: 0 }
    : {
        duration: ROW_IN_MS,
        delay: Math.min(position, ROW_STAGGER_LIMIT) * ROW_STAGGER_MS,
        easing: easeOut,
        css: fadeShift(ROW_SHIFT_REM),
      }

export const rowOut = (): TransitionConfig =>
  prefersReducedMotion.current
    ? { duration: 0 }
    : { duration: ROW_OUT_MS, css: (t) => `opacity: ${String(t)}` }

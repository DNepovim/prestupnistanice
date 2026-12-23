export const WAVE_STEP_CLASS =
  'cursor-pointer transition-transform duration-small ease-hover sm:hover:scale-y-[1.7] sm:[&:hover+*]:scale-y-[1.35] sm:[&:has(+*:hover)]:scale-y-[1.35] sm:[&:hover+*+*]:scale-y-[1.12] sm:[&:has(+*+*:hover)]:scale-y-[1.12] max-sm:data-[popped]:animate-step-pop max-sm:[--step-peak:1.7] motion-reduce:transition-none motion-reduce:animate-none'

export const WAVE_ORIGIN_CLASSES = {
  up: 'origin-bottom',
  down: 'origin-top',
} as const

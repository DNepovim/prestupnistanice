export const EVENT_LABEL_CLASS =
  'font-alt m-0 text-[0.7rem] leading-tight font-semibold tracking-[0.1em] text-black uppercase'

export const EVENT_GRID_CLASS =
  'm-0 grid list-none grid-cols-1 gap-x-12 gap-y-14 p-0 min-md:grid-cols-2'

export const EVENT_MASONRY_CLASS = [
  'm-0 mt-[calc(2rem-var(--mk-s))] -mr-(--mk-s) -mb-[calc(3.5rem-var(--mk-s))] -ml-(--mk-s) list-none p-0',
  'columns-1 gap-x-[calc(3rem-2*var(--mk-s))] min-md:columns-2',
  '[--mk-s:1.3rem] max-xl:[--mk-s:0.65rem]',
  '[&>li]:mb-[calc(3.5rem-2*var(--mk-s))] [&>li]:p-(--mk-s) [&>li]:pt-[calc(var(--mk-s)+1px)] [&>li]:break-inside-avoid',
].join(' ')

<script lang="ts">
  import { onMount, tick } from 'svelte'

  import Icon from '@/components/Icon.svelte'
  import SamplePageImage from '@/components/sample/SamplePageImage.svelte'
  import SampleStep from '@/components/sample/SampleStep.svelte'
  import {
    describeVisiblePages,
    getFirstPageOfSpread,
    getMaxSpread,
    getSpreadOfPage,
    getSpreadPageIndexes,
    isSingleLayoutPreferred,
    TURN_DELTA,
    type SampleViewPage,
    type TurnDirection,
  } from '@/utils/sampleSpread'

  type Props = {
    pages: SampleViewPage[]
    title: string
    startsWithSpread: boolean
    focusPage: number
    modal?: boolean
    zoomButton?: HTMLButtonElement
    onzoom?: () => void
  }

  let {
    pages,
    title,
    startsWithSpread,
    focusPage = $bindable(),
    modal = false,
    zoomButton = $bindable(),
    onzoom,
  }: Props = $props()

  const TURN_MS = 700
  const SWIPE_THRESHOLD_PX = 40
  const PRELOAD_STEPS = 1
  const LENS_ZOOM = 2
  const LENS_SIZE_PX = 144
  const LENS_BORDER_PX = 4
  const MIN_SPREAD_WIDTH_PX = 640

  let turning = $state<TurnDirection>()
  let flipped = $state(false)
  let reducedMotion = $state(false)
  let root = $state<HTMLDivElement>()
  let stageWidth = $state(0)
  let stageHeight = $state(0)
  let mounted = $state(false)
  let dragStartX: number | undefined
  let turnTimer: ReturnType<typeof setTimeout> | undefined
  let preloaded: Record<string, HTMLImageElement> = {}
  let lens = $state<{
    x: number
    y: number
    src: string
    size: string
    position: string
  }>()

  const shift = $derived(startsWithSpread ? 1 : 0)
  const ratio = $derived(pages[0] ? pages[0].width / pages[0].height : 2 / 3)
  const maxSpread = $derived(getMaxSpread(pages.length, shift))
  const single = $derived(
    modal &&
      (stageWidth < MIN_SPREAD_WIDTH_PX ||
        isSingleLayoutPreferred(stageWidth, stageHeight, ratio)),
  )
  const lastPosition = $derived(single ? pages.length - 1 : maxSpread)
  const position = $derived(
    single
      ? Math.min(focusPage, pages.length - 1)
      : getSpreadOfPage(focusPage, shift, maxSpread),
  )
  const target = $derived(turning ? position + TURN_DELTA[turning] : position)
  const indexesOf = (spread: number) => getSpreadPageIndexes(spread, shift)
  const leftOf = (spread: number) => pages[indexesOf(spread).left]
  const rightOf = (spread: number) => pages[indexesOf(spread).right]
  const baseLeft = $derived(
    single ? undefined : leftOf(turning === 'prev' ? target : position),
  )
  const baseRight = $derived(
    single ? pages[position] : rightOf(turning === 'next' ? target : position),
  )
  const leafFront = $derived(rightOf(turning === 'next' ? position : target))
  const leafBack = $derived(leftOf(turning === 'next' ? target : position))
  const angle = $derived(flipped === (turning === 'next') ? -180 : 0)
  const atStart = $derived(position <= 0)
  const atEnd = $derived(position >= lastPosition)
  const progress = $derived(lastPosition > 0 ? position / lastPosition : 0)
  const label = $derived(
    describeVisiblePages(
      single ? [position] : [indexesOf(position).left, indexesOf(position).right],
      pages.length,
    ),
  )

  const imageSrc = (page: SampleViewPage) => (modal ? page.largeSrc : page.src)

  const preload = (page: SampleViewPage | undefined) => {
    if (!page) {
      return
    }
    const src = imageSrc(page)
    if (src in preloaded) {
      return
    }
    const image = document.createElement('img')
    image.src = src
    preloaded = { ...preloaded, [src]: image }
    image.decode().catch(() => undefined)
  }

  $effect(() => {
    if (!mounted) {
      return
    }
    Array.from({ length: PRELOAD_STEPS * 2 + 1 }, (_, i) => position + i - PRELOAD_STEPS)
      .filter((step) => step >= 0 && step <= lastPosition)
      .forEach((step) => {
        if (single) {
          preload(pages[step])
          return
        }
        preload(leftOf(step))
        preload(rightOf(step))
      })
  })

  const goTo = (step: number) => {
    focusPage = single ? step : getFirstPageOfSpread(step, shift)
  }

  const turn = async (direction: TurnDirection) => {
    const next = position + TURN_DELTA[direction]
    if (turning || next < 0 || next > lastPosition) {
      return
    }
    lens = undefined
    if (single || reducedMotion) {
      goTo(next)
      return
    }
    turning = direction
    await tick()
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        flipped = true
      })
    })
    turnTimer = setTimeout(() => {
      goTo(next)
      turning = undefined
      flipped = false
    }, TURN_MS)
  }

  const jump = (step: number) => {
    if (!turning) {
      goTo(step)
    }
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (!modal && !root?.contains(document.activeElement)) {
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      void turn('next')
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      void turn('prev')
    }
    if (event.key === 'Home') {
      event.preventDefault()
      jump(0)
    }
    if (event.key === 'End') {
      event.preventDefault()
      jump(lastPosition)
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    dragStartX = event.clientX
  }

  const onPointerUp = (event: PointerEvent) => {
    if (dragStartX === undefined) {
      return
    }
    const delta = event.clientX - dragStartX
    dragStartX = undefined
    if (Math.abs(delta) >= SWIPE_THRESHOLD_PX) {
      void turn(delta < 0 ? 'next' : 'prev')
      return
    }
    onzoom?.()
  }

  const onPointerMove = (event: PointerEvent) => {
    const hasMouse =
      event.pointerType === 'mouse' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const host =
      event.target instanceof Element ? event.target.closest('[data-lens-page]') : null
    const page = pages[Number(host?.getAttribute('data-lens-page'))]
    if (!hasMouse || turning || !host || !page) {
      lens = undefined
      return
    }
    const rect = host.getBoundingClientRect()
    const offset = LENS_SIZE_PX / 2 - LENS_BORDER_PX
    lens = {
      x: event.clientX,
      y: event.clientY,
      src: page.largeSrc,
      size: `${String(rect.width * LENS_ZOOM)}px ${String(rect.height * LENS_ZOOM)}px`,
      position: `${String(offset - (event.clientX - rect.left) * LENS_ZOOM)}px ${String(offset - (event.clientY - rect.top) * LENS_ZOOM)}px`,
    }
  }

  onMount(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      reducedMotion = motion.matches
    }
    sync()
    mounted = true
    motion.addEventListener('change', sync)
    return () => {
      motion.removeEventListener('change', sync)
      clearTimeout(turnTimer)
    }
  })
</script>

<svelte:window onkeydown={onKeyDown} />

<div
  bind:this={root}
  class={['w-full', modal && 'flex h-full min-h-0 flex-col']}
  style:--ar={single ? ratio : ratio * 2}
>
  {#if modal}
    <div data-keep class="mx-auto w-fit px-14 pb-4 text-center">
      <h2 class="font-head text-xl leading-tight min-md:text-2xl">{title}</h2>
      <p class="font-alt mt-1 text-xs tracking-wider uppercase">{label}</p>
    </div>
  {/if}
  <div
    class={[
      modal
        ? 'flex min-h-0 flex-1 items-center justify-center [container-type:size]'
        : 'px-5 min-sm:px-8',
    ]}
    bind:clientWidth={stageWidth}
    bind:clientHeight={stageHeight}
  >
    <div
      data-keep
      role="group"
      aria-label={`Ukázka z knihy ${title}. Listujte tlačítky, šipkami nebo tažením.`}
      class={[
        'relative min-w-0 touch-pan-y select-none [perspective:2400px]',
        modal ? 'w-[min(calc(100cqw-3.5rem),calc(100cqh*var(--ar)))]' : 'w-full',
        !modal && onzoom && 'cursor-zoom-in',
      ]}
      style:aspect-ratio={single ? ratio : ratio * 2}
      onpointerdown={onPointerDown}
      onpointerup={onPointerUp}
      onpointermove={onPointerMove}
      onpointerleave={() => (lens = undefined)}
      onpointercancel={() => (dragStartX = undefined)}
    >
      <span
        aria-hidden="true"
        class="pointer-events-none absolute top-0 right-[calc(100%-2px)] -bottom-1.5 bg-[repeating-linear-gradient(90deg,white_0_2px,var(--color-brand-first-300)_2px_3px)] shadow-[inset_0_-2px_0_rgba(0,0,0,0.1)] motion-safe:transition-[width] motion-safe:duration-500"
        style:width={`calc(${String(progress)} * 1.1rem)`}
      ></span>
      <span
        aria-hidden="true"
        class="pointer-events-none absolute top-0 left-[calc(100%-2px)] -bottom-1.5 bg-[repeating-linear-gradient(90deg,white_0_2px,var(--color-brand-first-300)_2px_3px)] shadow-[inset_0_-2px_0_rgba(0,0,0,0.1)] motion-safe:transition-[width] motion-safe:duration-500"
        style:width={`calc(${String(1 - progress)} * 1.1rem)`}
      ></span>
      {#if single}
        <div
          data-lens-page={baseRight ? pages.indexOf(baseRight) : undefined}
          class="bg-brand-first-50 absolute inset-0 shadow-[0_0.2rem_1rem_rgba(0,0,0,0.12)]"
        >
          <SamplePageImage
            page={baseRight}
            large={modal}
            alt={`Strana ${String(pages.indexOf(baseRight) + 1)}`}
          />
        </div>
      {:else}
        <div
          data-lens-page={baseLeft ? pages.indexOf(baseLeft) : undefined}
          class={[
            'absolute top-0 left-0 h-full w-1/2',
            baseLeft &&
              'bg-brand-first-50 shadow-[inset_-1.2rem_0_1.2rem_-1rem_rgba(0,0,0,0.2),-0.2rem_0.2rem_1rem_rgba(0,0,0,0.12)]',
          ]}
        >
          <SamplePageImage
            page={baseLeft}
            large={modal}
            alt={`Strana ${String(pages.indexOf(baseLeft) + 1)}`}
          />
        </div>
        <div
          data-lens-page={baseRight ? pages.indexOf(baseRight) : undefined}
          class={[
            'absolute top-0 left-1/2 h-full w-1/2',
            baseRight &&
              'bg-brand-first-50 shadow-[inset_1.2rem_0_1.2rem_-1rem_rgba(0,0,0,0.2),0.2rem_0.2rem_1rem_rgba(0,0,0,0.12)]',
          ]}
        >
          <SamplePageImage
            page={baseRight}
            large={modal}
            alt={`Strana ${String(pages.indexOf(baseRight) + 1)}`}
          />
        </div>
        {#if turning}
          <div
            class="absolute top-0 left-1/2 h-full w-1/2 origin-left transition-transform duration-700 ease-in-out [transform-style:preserve-3d]"
            style:transform={`rotateY(${String(angle)}deg)`}
          >
            <div class="absolute inset-0 [backface-visibility:hidden]">
              <SamplePageImage page={leafFront} large={modal} alt="" />
            </div>
            <div
              class="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]"
            >
              <SamplePageImage page={leafBack} large={modal} alt="" />
            </div>
          </div>
        {/if}
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/10 to-transparent"
        ></div>
      {/if}
    </div>
  </div>
  <div
    data-keep
    class={[
      'items-center',
      modal
        ? 'flex justify-center gap-16 pt-3 pb-1'
        : 'mt-4 grid grid-cols-[1fr_auto_1fr] gap-4 [&>:first-child]:justify-self-start [&>:last-child]:justify-self-end',
    ]}
  >
    <SampleStep direction="prev" disabled={atStart} onstep={() => turn('prev')} />
    {#if !modal && onzoom}
      <button
        type="button"
        bind:this={zoomButton}
        class="text-brand-first-500 flex size-11 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2"
        onclick={onzoom}
      >
        <Icon name="magnifying-glass-plus" class="text-2xl" />
        <span class="sr-only">Zvětšit</span>
      </button>
    {/if}
    <SampleStep direction="next" disabled={atEnd} onstep={() => turn('next')} />
  </div>
  <p class="sr-only" role="status">{label}</p>
</div>

{#if lens}
  <div
    aria-hidden="true"
    class="pointer-events-none fixed z-10 size-36 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-white bg-no-repeat shadow-[0_0_0_1.5px_black,0_0.5rem_1.4rem_rgba(0,0,0,0.35)]"
    style:left={`${String(lens.x)}px`}
    style:top={`${String(lens.y)}px`}
    style:background-image={`url("${lens.src}")`}
    style:background-size={lens.size}
    style:background-position={lens.position}
  ></div>
{/if}

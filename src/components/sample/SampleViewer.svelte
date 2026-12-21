<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { SvelteSet } from 'svelte/reactivity'

  import Icon from '@/components/Icon.svelte'
  import SampleLeafStrip from '@/components/sample/SampleLeafStrip.svelte'
  import SamplePageImage from '@/components/sample/SamplePageImage.svelte'
  import SampleSheets from '@/components/sample/SampleSheets.svelte'
  import SampleStep from '@/components/sample/SampleStep.svelte'
  import {
    describeVisiblePages,
    easeInOut,
    getAngleOfFraction,
    getEdgeFraction,
    getFirstRealSlotOfSpread,
    getRealSlotIndexes,
    getSingleIndex,
    getSpreadOfSlot,
    isSingleLayoutPreferred,
    TURN_DELTA,
    type SampleSlot,
    type SampleViewPage,
    type TurnDirection,
  } from '@/utils/sampleSpread'

  type Props = {
    slots: SampleSlot[]
    pageCount: number
    title: string
    focusSlot: number
    modal?: boolean
    zoomButton?: HTMLButtonElement
    onzoom?: () => void
  }

  type Drag = {
    pointerId: number
    startX: number
    startY: number
    lastX: number
    lastTime: number
    velocity: number
    direction?: TurnDirection
    spineX: number
    travel: number
    fraction: number
  }

  let {
    slots,
    pageCount,
    title,
    focusSlot = $bindable(),
    modal = false,
    zoomButton = $bindable(),
    onzoom,
  }: Props = $props()

  const TURN_MS = 700
  const SWIPE_THRESHOLD_PX = 40
  const DRAG_START_PX = 8
  const FLING_VELOCITY = 0.35
  const MIN_FLING_FRACTION = 0.08
  const LEAF_STRIPS = 10
  const BEND_DEGREES = 2.2
  const MAX_SHADE = 0.18
  const SHEETS = 6
  const LENS_ZOOM = 2
  const LENS_SIZE_PX = 144
  const LENS_BORDER_PX = 4
  const MIN_SPREAD_WIDTH_PX = 640
  const INLINE_SIZE_RATIO = 0.75
  const CHROME_HEIGHT = '12rem'

  let turning = $state<TurnDirection>()
  let angle = $state(0)
  let reducedMotion = $state(false)
  let finePointer = $state(false)
  let lensOn = $state(false)
  let root = $state<HTMLDivElement>()
  let group = $state<HTMLDivElement>()
  let stageWidth = $state(0)
  let stageHeight = $state(0)
  let mounted = $state(false)
  let drag: Drag | undefined
  let animationFrame = 0
  const preloaded = new SvelteSet<string>()
  let lens = $state<{
    x: number
    y: number
    src: string
    size: string
    position: string
  }>()

  const reals = $derived(getRealSlotIndexes(slots))
  const firstReal = $derived(slots.find((slot) => slot))
  const ratio = $derived(firstReal ? firstReal.width / firstReal.height : 2 / 3)
  const single = $derived(
    modal &&
      (stageWidth < MIN_SPREAD_WIDTH_PX ||
        isSingleLayoutPreferred(stageWidth, stageHeight, ratio)),
  )
  const lastPosition = $derived(single ? reals.length - 1 : slots.length / 2 - 1)
  const position = $derived(
    single ? getSingleIndex(reals, focusSlot) : getSpreadOfSlot(focusSlot),
  )
  const target = $derived(turning ? position + TURN_DELTA[turning] : position)
  const leftOf = (spread: number) => slots[spread * 2]
  const rightOf = (spread: number) => slots[spread * 2 + 1]
  const baseLeft = $derived(
    single ? undefined : leftOf(turning === 'prev' ? target : position),
  )
  const singlePage = (index: number) => slots[reals[index] ?? 0]
  const baseRight = $derived(
    single
      ? singlePage(turning === 'next' ? target : position)
      : rightOf(turning === 'next' ? target : position),
  )
  const leafFront = $derived(
    single
      ? singlePage(turning === 'next' ? position : target)
      : rightOf(turning === 'next' ? position : target),
  )
  const leafBack = $derived(
    single ? undefined : leftOf(turning === 'next' ? target : position),
  )
  const atStart = $derived(position <= 0)
  const atEnd = $derived(position >= lastPosition)
  const progress = $derived(lastPosition > 0 ? position / lastPosition : 0)
  const leftSheets = $derived(Math.round(progress * SHEETS))
  const rightSheets = $derived(Math.round((1 - progress) * SHEETS))
  const turnRadians = $derived((Math.abs(angle) * Math.PI) / 180)
  const bend = $derived(
    turning ? (turning === 'next' ? -1 : 1) * BEND_DEGREES * Math.sin(turnRadians) : 0,
  )
  const shade = $derived(MAX_SHADE * Math.sin(turnRadians))
  const label = $derived(
    describeVisiblePages(
      single ? [baseRight] : [leftOf(position), rightOf(position)],
      pageCount,
    ),
  )
  const sizeStyle = $derived(
    modal
      ? undefined
      : `min(100%, calc((100dvh - ${CHROME_HEIGHT}) * ${String(INLINE_SIZE_RATIO)} * ${String(ratio * 2)}))`,
  )

  const pageAlt = (page: SampleSlot) => {
    if (!page) {
      return ''
    }
    return page.number === undefined
      ? `Obálka knihy ${title}`
      : `Strana ${String(page.number)}`
  }

  const preload = (page: SampleViewPage | undefined) => {
    if (!page) {
      return
    }
    const src = modal ? page.largeSrc : page.src
    if (preloaded.has(src)) {
      return
    }
    const image = document.createElement('img')
    image.src = src
    preloaded.add(src)
    image.decode().catch(() => undefined)
  }

  $effect(() => {
    if (!mounted) {
      return
    }
    if (single) {
      ;[-1, 0, 1].forEach((offset) => {
        preload(slots[reals[position + offset] ?? -1])
      })
      return
    }
    ;[-1, 0, 1].forEach((offset) => {
      preload(leftOf(position + offset))
      preload(rightOf(position + offset))
    })
  })

  const goTo = (step: number) => {
    lens = undefined
    focusSlot = single
      ? (reals[step] ?? focusSlot)
      : getFirstRealSlotOfSpread(slots, step)
  }

  const restoreFocus = async () => {
    const active = document.activeElement
    await tick()
    if (!(active instanceof HTMLElement) || !active.dataset.step) {
      return
    }
    if (window.getComputedStyle(active).visibility === 'hidden') {
      root?.querySelector<HTMLElement>('[data-step]:not(.invisible)')?.focus()
    }
  }

  const animateTo = (to: number, duration: number) =>
    new Promise<void>((resolve) => {
      const from = angle
      const startTime = window.performance.now()
      const step = (now: number) => {
        const t = duration <= 0 ? 1 : Math.min(1, (now - startTime) / duration)
        angle = from + (to - from) * easeInOut(t)
        if (t < 1) {
          animationFrame = window.requestAnimationFrame(step)
          return
        }
        resolve()
      }
      animationFrame = window.requestAnimationFrame(step)
    })

  const finishTurn = (direction: TurnDirection, completed: boolean) => {
    if (completed) {
      goTo(position + TURN_DELTA[direction])
    }
    turning = undefined
    angle = 0
    void restoreFocus()
  }

  const turn = async (direction: TurnDirection) => {
    const next = position + TURN_DELTA[direction]
    if (turning || next < 0 || next > lastPosition) {
      return
    }
    lens = undefined
    if (reducedMotion) {
      goTo(next)
      void restoreFocus()
      return
    }
    turning = direction
    angle = direction === 'next' ? 0 : -180
    await tick()
    await animateTo(direction === 'next' ? -180 : 0, TURN_MS)
    finishTurn(direction, true)
  }

  const jump = (step: number) => {
    if (!turning) {
      goTo(step)
      void restoreFocus()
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

  const canDrag = $derived(!reducedMotion)

  const beginDrag = (current: Drag, direction: TurnDirection, rect: DOMRect) => {
    const spineX = rect.left + rect.width / 2
    const far = direction === 'next' ? rect.left : rect.right
    drag = {
      ...current,
      direction,
      spineX,
      travel: Math.max(1, Math.abs(current.startX - far)),
      fraction: direction === 'next' ? 1 : -1,
    }
    turning = direction
    angle = direction === 'next' ? 0 : -180
    lens = undefined
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return
    }
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      spineX: 0,
      travel: 1,
      fraction: 1,
    }
    group?.setPointerCapture(event.pointerId)
  }

  const trackDrag = (current: Drag, event: PointerEvent) => {
    const direction = current.direction
    if (!direction) {
      const dx = event.clientX - current.startX
      const dy = event.clientY - current.startY
      const wanted: TurnDirection = dx < 0 ? 'next' : 'prev'
      const next = position + TURN_DELTA[wanted]
      if (
        canDrag &&
        !turning &&
        group &&
        Math.abs(dx) > DRAG_START_PX &&
        Math.abs(dx) > Math.abs(dy) &&
        next >= 0 &&
        next <= lastPosition
      ) {
        beginDrag(current, wanted, group.getBoundingClientRect())
      }
      return
    }
    window.cancelAnimationFrame(animationFrame)
    const fraction = getEdgeFraction(
      direction,
      current.startX,
      event.clientX,
      current.travel,
    )
    const elapsed = Math.max(1, event.timeStamp - current.lastTime)
    const moved = (event.clientX - current.lastX) * (direction === 'next' ? -1 : 1)
    drag = {
      ...current,
      fraction,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: current.velocity * 0.5 + (moved / elapsed) * 0.5,
    }
    angle = getAngleOfFraction(fraction)
  }

  const updateLens = (event: PointerEvent) => {
    const host =
      event.target instanceof Element ? event.target.closest('[data-lens-slot]') : null
    const page = slots[Number(host?.getAttribute('data-lens-slot'))]
    if (!lensOn || event.pointerType !== 'mouse' || turning || !host || !page) {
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

  const onPointerMove = (event: PointerEvent) => {
    if (drag?.pointerId === event.pointerId) {
      trackDrag(drag, event)
    }
    if (!drag?.direction) {
      updateLens(event)
    }
  }

  const releaseDrag = async (current: Drag, direction: TurnDirection) => {
    const turned =
      direction === 'next' ? (1 - current.fraction) / 2 : (current.fraction + 1) / 2
    const completes =
      turned > 0.5 || (current.velocity > FLING_VELOCITY && turned > MIN_FLING_FRACTION)
    const goal = completes
      ? direction === 'next'
        ? -180
        : 0
      : direction === 'next'
        ? 0
        : -180
    const remaining = Math.abs(goal - angle) / 180
    await animateTo(goal, Math.max(120, TURN_MS * remaining))
    finishTurn(direction, completes)
  }

  const tap = (event: PointerEvent) => {
    if (!modal) {
      onzoom?.()
      return
    }
    const rect = group?.getBoundingClientRect()
    if (!rect) {
      return
    }
    void turn(event.clientX > rect.left + rect.width / 2 ? 'next' : 'prev')
  }

  const onPointerUp = (event: PointerEvent) => {
    const current = drag
    drag = undefined
    if (current?.pointerId !== event.pointerId) {
      return
    }
    if (current.direction) {
      void releaseDrag(current, current.direction)
      return
    }
    const dx = event.clientX - current.startX
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      void turn(dx < 0 ? 'next' : 'prev')
      return
    }
    if (Math.abs(dx) < DRAG_START_PX) {
      tap(event)
    }
  }

  const onPointerCancel = () => {
    const current = drag
    drag = undefined
    if (current?.direction) {
      void releaseDrag(
        { ...current, fraction: current.direction === 'next' ? 1 : -1 },
        current.direction,
      )
    }
  }

  onMount(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => {
      reducedMotion = motion.matches
      finePointer = pointer.matches
    }
    sync()
    mounted = true
    motion.addEventListener('change', sync)
    pointer.addEventListener('change', sync)
    return () => {
      motion.removeEventListener('change', sync)
      pointer.removeEventListener('change', sync)
      window.cancelAnimationFrame(animationFrame)
    }
  })
</script>

<svelte:window onkeydown={onKeyDown} />

<div
  bind:this={root}
  class={[
    'w-full [--sheet-step:3px] max-sm:[--sheet-step:2px]',
    modal && 'flex h-full min-h-0 flex-col',
  ]}
  style:--ar={single ? ratio : ratio * 2}
>
  {#if modal}
    <h2
      data-keep
      class="font-head mx-auto w-fit px-14 pb-4 text-center text-xl leading-tight min-md:text-2xl"
    >
      {title}
    </h2>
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
      bind:this={group}
      data-keep
      role="group"
      aria-label={`Ukázka z knihy ${title}. Listujte tlačítky, šipkami, klikem nebo tažením.`}
      class={[
        'relative mx-auto min-w-0 touch-pan-y select-none [perspective:4000px]',
        modal ? 'w-[min(calc(100cqw-3.5rem),calc(100cqh*var(--ar)))]' : 'w-full',
        !modal && onzoom && 'cursor-zoom-in',
        modal && lensOn && 'cursor-crosshair',
      ]}
      style:aspect-ratio={single ? ratio : ratio * 2}
      style:width={sizeStyle}
      onpointerdown={onPointerDown}
      onpointerup={onPointerUp}
      onpointermove={onPointerMove}
      onpointerleave={() => (lens = undefined)}
      onpointercancel={onPointerCancel}
    >
      <SampleSheets side="left" count={leftSheets} max={SHEETS} {single} />
      <SampleSheets side="right" count={rightSheets} max={SHEETS} {single} />
      {#if single}
        <div
          data-lens-slot={reals[position]}
          class="bg-paper absolute inset-0 bg-(image:--paper-image) shadow-[0_0.2rem_1rem_rgba(0,0,0,0.12)]"
        >
          <SamplePageImage page={baseRight} large={modal} alt={pageAlt(baseRight)} />
        </div>
      {:else}
        <div
          data-lens-slot={baseLeft ? position * 2 : undefined}
          class="bg-paper absolute top-0 left-0 h-full w-1/2 bg-(image:--paper-image) shadow-[inset_-1.2rem_0_1.2rem_-1rem_rgba(0,0,0,0.2),-0.2rem_0.2rem_1rem_rgba(0,0,0,0.12)]"
        >
          <SamplePageImage page={baseLeft} large={modal} alt={pageAlt(baseLeft)} />
        </div>
        <div
          data-lens-slot={baseRight ? position * 2 + 1 : undefined}
          class="bg-paper absolute top-0 left-1/2 h-full w-1/2 bg-(image:--paper-image) shadow-[inset_1.2rem_0_1.2rem_-1rem_rgba(0,0,0,0.2),0.2rem_0.2rem_1rem_rgba(0,0,0,0.12)]"
        >
          <SamplePageImage page={baseRight} large={modal} alt={pageAlt(baseRight)} />
        </div>
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/10 to-transparent"
        ></div>
      {/if}
      {#if turning}
        <div
          data-sample-leaf
          class={[
            'pointer-events-none absolute top-0 h-full [transform-style:preserve-3d]',
            single ? 'left-0 w-full' : 'left-1/2 w-1/2',
          ]}
        >
          <SampleLeafStrip
            index={0}
            count={LEAF_STRIPS}
            rotate={angle}
            {bend}
            {shade}
            front={leafFront}
            back={leafBack}
            large={modal}
          />
        </div>
      {/if}
    </div>
  </div>
  <div
    data-keep
    class={[
      'items-center',
      modal
        ? 'flex justify-center gap-10 pt-4 pb-1 min-sm:gap-16'
        : 'mt-5 grid grid-cols-[1fr_auto_1fr] gap-4 [&>:first-child]:justify-self-start [&>:last-child]:justify-self-end',
    ]}
  >
    <SampleStep direction="prev" hidden={atStart} onstep={() => turn('prev')} />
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
    {#if modal && finePointer}
      <button
        type="button"
        aria-pressed={lensOn}
        class={[
          'text-brand-first-500 flex size-11 cursor-pointer items-center justify-center border focus-visible:outline-2 focus-visible:outline-offset-2',
          lensOn ? 'border-current' : 'border-transparent',
        ]}
        onclick={() => {
          lensOn = !lensOn
          lens = undefined
        }}
      >
        <Icon name="magnifying-glass" class="text-2xl" />
        <span class="sr-only">Lupa</span>
      </button>
    {/if}
    <SampleStep direction="next" hidden={atEnd} onstep={() => turn('next')} />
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

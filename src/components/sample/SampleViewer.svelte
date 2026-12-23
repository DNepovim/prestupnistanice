<script lang="ts">
  import '@/styles/page-flip.css'

  import type {
    PageFlip,
    PageFlipOrientation,
    PageFlipState,
  } from 'page-flip/dist/js/page-flip.module.js'
  import { onMount, tick, untrack } from 'svelte'

  import SampleControls from '@/components/sample/SampleControls.svelte'
  import { DURATION_PANEL_MS, EASE_HOVER, EASE_IN } from '@/utils/motion'
  import { createCornerCurl } from '@/utils/sampleCorner'
  import { createSampleSheets } from '@/utils/sampleSheets'
  import {
    describeVisiblePages,
    type SampleSlot,
    type SampleViewPage,
  } from '@/utils/sampleSpread'

  const matches = (query: string) =>
    typeof window !== 'undefined' && window.matchMedia(query).matches

  type Props = {
    slots: SampleSlot[]
    pageCount: number
    title: string
    pageIndex: number
    modal?: boolean
    active?: boolean
    zoomButton?: HTMLButtonElement
    onzoom?: () => void
    lensOn?: boolean
    openFrom?: DOMRect
    bookWidth?: number
    hostElement?: HTMLElement
    closeAnimation?: (to: DOMRect) => Promise<void>
  }

  let {
    slots,
    pageCount,
    title,
    pageIndex = $bindable(),
    modal = false,
    active = true,
    zoomButton = $bindable(),
    onzoom,
    lensOn = false,
    openFrom,
    bookWidth = $bindable(),
    hostElement = $bindable(),
    closeAnimation = $bindable(),
  }: Props = $props()

  const CLOSE_MS = DURATION_PANEL_MS
  const CLOSE_EASING = EASE_IN
  const OPEN_MS = DURATION_PANEL_MS
  const OPEN_EASING = EASE_HOVER
  const FLIPPING_MS = 800
  const MIN_PAGE_WIDTH_PX = 200
  const MAX_SHADOW_OPACITY = 0.5
  const CLICK_TOLERANCE_PX = 8
  const REVEAL_THRESHOLD = 0.6
  const LENS_ZOOM = 2
  const LENS_SIZE_PX = 144
  const LENS_BORDER_PX = 4
  const INLINE_SIZE_RATIO = 0.75
  const CHROME_HEIGHT = '12rem'

  let sheetLayout: ((position: number, maxPosition: number) => void) | undefined
  let cornerCurl: ReturnType<typeof createCornerCurl> | undefined
  let root = $state<HTMLDivElement>()
  let host = $state<HTMLDivElement>()
  let stageWidth = $state(0)
  let flip = $state<PageFlip>()
  let index = $state(untrack(() => pageIndex))
  let orientation = $state<PageFlipOrientation>('landscape')
  let flipState = $state<PageFlipState>('read')
  let reducedMotion = $state(matches('(prefers-reduced-motion: reduce)'))
  let finePointer = $state(matches('(hover: hover) and (pointer: fine)'))
  let revealed = $state(false)
  let lens = $state<{
    x: number
    y: number
    src: string
    size: string
    position: string
  }>()
  let downAt: { x: number; y: number } | undefined
  let opened = false

  const lastIndex = $derived(slots.length - 1)
  const pageSample = $derived(
    slots.find((slot) => slot?.number !== undefined) ?? slots[0],
  )
  const ratio = $derived(pageSample ? pageSample.width / pageSample.height : 2 / 3)
  const inlinePortrait = $derived(stageWidth < MIN_PAGE_WIDTH_PX * 2)
  const inlineRatio = $derived(inlinePortrait ? ratio : ratio * 2)
  const inlineWidth = $derived(
    `min(100%, calc((100dvh - ${CHROME_HEIGHT}) * ${String(INLINE_SIZE_RATIO)} * ${String(inlineRatio)}))`,
  )
  const atStart = $derived(index <= 0)
  const maxPosition = $derived(
    orientation === 'portrait'
      ? slots[lastIndex]
        ? lastIndex
        : lastIndex - 1
      : lastIndex - 1,
  )
  const atEnd = $derived(index >= maxPosition)
  const visible = $derived.by(() => {
    if (orientation === 'portrait' || index === 0) {
      return [slots[index]]
    }
    return [slots[index], slots[index + 1]]
  })
  const label = $derived(describeVisiblePages(visible, pageCount))

  const pageAlt = (page: SampleViewPage) =>
    page.number === undefined ? `Obálka knihy ${title}` : `Strana ${String(page.number)}`

  const createPageElement = (slot: SampleSlot, position: number) => {
    const element = document.createElement('div')
    element.className = 'bg-paper relative overflow-hidden bg-(image:--paper-image)'
    element.dataset.density = 'soft'
    if (!slot) {
      element.className = 'relative overflow-hidden bg-white'
    }
    if (slot) {
      const image = document.createElement('img')
      image.src = modal && finePointer ? slot.largeSrc : slot.src
      image.width = slot.width
      image.height = slot.height
      image.alt = pageAlt(slot)
      image.draggable = false
      image.className =
        slot.number === undefined
          ? 'size-full object-contain'
          : 'size-full bg-white object-cover'
      element.dataset.lensSrc = slot.largeSrc
      element.append(image)
    }
    if (position > 0) {
      const gutter = document.createElement('div')
      gutter.setAttribute('aria-hidden', 'true')
      gutter.className = [
        'pointer-events-none absolute inset-y-0 w-10 from-black/20 to-transparent',
        position % 2 === 1 ? 'right-0 bg-gradient-to-l' : 'left-0 bg-gradient-to-r',
      ].join(' ')
      element.append(gutter)
    }
    return element
  }

  const syncFromFlip = (instance: PageFlip) => {
    index = instance.getCurrentPageIndex()
    pageIndex = index
    orientation = instance.getOrientation()
    bookWidth = instance.getBoundsRect().pageWidth * (orientation === 'portrait' ? 1 : 2)
    sheetLayout?.(index, orientation === 'portrait' ? lastIndex : lastIndex - 1)
  }

  const restoreFocus = async () => {
    const focused = document.activeElement
    await tick()
    if (!(focused instanceof HTMLElement) || !focused.dataset.step) {
      return
    }
    if (window.getComputedStyle(focused).visibility === 'hidden') {
      root?.querySelector<HTMLElement>('[data-step]:not(.invisible)')?.focus()
    }
  }

  const go = (direction: 'next' | 'prev') => {
    if (!flip || (direction === 'next' ? atEnd : atStart)) {
      return
    }
    cornerCurl?.cancel()
    lens = undefined
    if (reducedMotion) {
      if (direction === 'next') {
        flip.turnToNextPage()
      } else {
        flip.turnToPrevPage()
      }
      syncFromFlip(flip)
      void restoreFocus()
      return
    }
    if (direction === 'next') {
      flip.flipNext()
    } else {
      flip.flipPrev()
    }
  }

  const jump = (target: number) => {
    if (!flip) {
      return
    }
    cornerCurl?.cancel()
    lens = undefined
    flip.turnToPage(target)
    syncFromFlip(flip)
    void restoreFocus()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (!modal && !root?.contains(document.activeElement)) {
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      go('next')
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go('prev')
    }
    if (event.key === 'Home') {
      event.preventDefault()
      jump(0)
    }
    if (event.key === 'End') {
      event.preventDefault()
      jump(maxPosition)
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    downAt = { x: event.clientX, y: event.clientY }
  }

  const requestZoom = () => {
    onzoom?.()
  }

  const onClick = (event: MouseEvent) => {
    if (modal || !onzoom) {
      return
    }
    const moved = downAt
      ? Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y)
      : 0
    if (moved < CLICK_TOLERANCE_PX) {
      requestZoom()
    }
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!lensOn) {
      cornerCurl?.onMove(event)
    }
    const page =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-lens-src]')
        : null
    const src = page?.dataset.lensSrc
    if (
      !lensOn ||
      event.pointerType !== 'mouse' ||
      flipState !== 'read' ||
      !page ||
      !src
    ) {
      lens = undefined
      return
    }
    const rect = page.getBoundingClientRect()
    const offset = LENS_SIZE_PX / 2 - LENS_BORDER_PX
    lens = {
      x: event.clientX,
      y: event.clientY,
      src,
      size: `${String(rect.width * LENS_ZOOM)}px ${String(rect.height * LENS_ZOOM)}px`,
      position: `${String(offset - (event.clientX - rect.left) * LENS_ZOOM)}px ${String(offset - (event.clientY - rect.top) * LENS_ZOOM)}px`,
    }
  }

  const getBookKeyframes = (other: DOMRect) => {
    const target = host
    if (!target || bookWidth <= 0) {
      return undefined
    }
    const hostRect = target.getBoundingClientRect()
    const centreX = hostRect.left + hostRect.width / 2
    const centreY = hostRect.top + hostRect.height / 2
    return {
      transformOrigin: `${String(hostRect.width / 2)}px ${String(hostRect.height / 2)}px`,
      transform: `translate(${String(other.left + other.width / 2 - centreX)}px, ${String(other.top + other.height / 2 - centreY)}px) scale(${String(other.width / bookWidth)})`,
    }
  }

  const playOpening = (instance: PageFlip) => {
    const from = openFrom
    const target = host
    if (!target) {
      return
    }
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        target.style.visibility = ''
        const start = from ? getBookKeyframes(from) : undefined
        if (!modal || !start || reducedMotion || instance.getState() !== 'read') {
          return
        }
        target.animate(
          [start, { transformOrigin: start.transformOrigin, transform: 'none' }],
          {
            duration: OPEN_MS,
            easing: OPEN_EASING,
          },
        )
      })
    })
  }

  const playClosing = async (to: DOMRect) => {
    const end = getBookKeyframes(to)
    if (!host || !end || reducedMotion) {
      return
    }
    cornerCurl?.cancel()
    await host.animate(
      [{ transformOrigin: end.transformOrigin, transform: 'none' }, end],
      {
        duration: CLOSE_MS,
        easing: CLOSE_EASING,
        fill: 'forwards',
      },
    ).finished
  }

  $effect(() => {
    if (active && flip && untrack(() => pageIndex) !== untrack(() => index)) {
      flip.turnToPage(untrack(() => pageIndex))
      syncFromFlip(flip)
    }
  })

  $effect(() => {
    hostElement = host
    closeAnimation = modal ? playClosing : undefined
  })

  $effect(() => {
    const container = host
    if (!container) {
      return
    }
    const element = document.createElement('div')
    element.style.width = '100%'
    element.style.height = '100%'
    container.append(element)
    if (modal && openFrom && !reducedMotion) {
      container.style.visibility = 'hidden'
    }
    const isModal = modal
    const reduced = reducedMotion
    const startPage = untrack(() => pageIndex)
    const pages = slots.map(createPageElement)
    let disposed = false
    let instance: PageFlip | undefined
    let observer: ResizeObserver | undefined
    void import('page-flip/dist/js/page-flip.module.js')
      .then(({ PageFlip: Book }) => {
        if (disposed) {
          return
        }
        const created = new Book(element, {
          width: Math.round(ratio * 1000),
          height: 1000,
          size: 'stretch',
          minWidth: MIN_PAGE_WIDTH_PX,
          maxWidth: 4000,
          minHeight: 100,
          maxHeight: 4000,
          startPage,
          showCover: true,
          usePortrait: true,
          autoSize: false,
          drawShadow: !reduced,
          flippingTime: reduced ? 1 : FLIPPING_MS,
          maxShadowOpacity: MAX_SHADOW_OPACITY,
          mobileScrollSupport: true,
          showPageCorners: false,
          useMouseEvents: !reduced,
          disableFlipByClick: !isModal,
        })
        created.loadFromHTML(pages)
        created.getPageCollection().getPages()[0]?.setDensity('soft')
        const wrapper = element.querySelector('.stf__wrapper')
        if (wrapper) {
          sheetLayout = createSampleSheets(wrapper, element)
        }
        if (!reduced) {
          cornerCurl = createCornerCurl(created, element)
        }
        created.on('flip', () => {
          syncFromFlip(created)
          void restoreFocus()
        })
        created.on('changeOrientation', (event) => {
          orientation = event.data
        })
        created.on('changeState', (event) => {
          flipState = event.data
          if (event.data !== 'read') {
            lens = undefined
          }
        })
        observer = new ResizeObserver(() => {
          created.update()
          syncFromFlip(created)
        })
        observer.observe(element)
        instance = created
        flip = created
        syncFromFlip(created)
        playOpening(created)
      })
      .catch(() => {
        container.style.visibility = ''
      })
    return () => {
      disposed = true
      cornerCurl?.cancel()
      observer?.disconnect()
      instance?.destroy()
      element.remove()
      sheetLayout = undefined
      cornerCurl = undefined
      container.style.visibility = ''
      flip = undefined
    }
  })

  $effect(() => {
    if (!revealed || !flip || opened || untrack(() => index) !== 0) {
      return
    }
    opened = true
    untrack(() => {
      go('next')
    })
  })

  onMount(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => {
      reducedMotion = motion.matches
      finePointer = pointer.matches
    }
    sync()
    motion.addEventListener('change', sync)
    pointer.addEventListener('change', sync)
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          revealed = true
          observer.disconnect()
        }
      },
      { threshold: REVEAL_THRESHOLD },
    )
    if (!modal && root) {
      observer.observe(root)
    }
    return () => {
      motion.removeEventListener('change', sync)
      pointer.removeEventListener('change', sync)
      observer.disconnect()
    }
  })
</script>

<svelte:window onkeydown={onKeyDown} />

<div bind:this={root} class={['w-full', modal && 'flex h-full min-h-0 flex-col']}>
  <div class={modal ? 'relative min-h-0 flex-1' : 'px-2'} bind:clientWidth={stageWidth}>
    <div
      bind:this={host}
      data-keep
      role="group"
      aria-label={`Ukázka z knihy ${title}. Listujte tlačítky, šipkami, klikem nebo tažením.`}
      class={[
        modal ? 'absolute inset-0' : 'relative mx-auto select-none',
        'cursor-grab active:cursor-grabbing data-turning:cursor-grabbing',
        modal && lensOn && 'cursor-crosshair!',
      ]}
      data-turning={flipState === 'user_fold' || flipState === 'flipping'
        ? ''
        : undefined}
      inert={!active}
      style:visibility={active ? undefined : 'hidden'}
      style:aspect-ratio={modal ? undefined : inlineRatio}
      style:width={modal ? undefined : inlineWidth}
      onpointerdown={onPointerDown}
      onpointerdowncapture={() => cornerCurl?.cancel()}
      onclick={onClick}
      onpointermove={onPointerMove}
      onpointerleave={() => {
        lens = undefined
        cornerCurl?.onLeave()
      }}
    ></div>
  </div>
  <SampleControls
    {atStart}
    {atEnd}
    onprev={() => {
      go('prev')
    }}
    onnext={() => {
      go('next')
    }}
    bind:zoomButton
    onzoom={modal || !onzoom ? undefined : requestZoom}
  />
  <p class="sr-only" role="status">{label}</p>
</div>

{#if lens}
  <div
    aria-hidden="true"
    class="pointer-events-none fixed z-10 size-36 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-white bg-no-repeat shadow-[0_0_0_1.5px_var(--color-brand-first-950),0_0.5rem_1.4rem_color-mix(in_srgb,var(--color-brand-first-950)_35%,transparent)]"
    style:left={`${String(lens.x)}px`}
    style:top={`${String(lens.y)}px`}
    style:background-image={`url("${lens.src}")`}
    style:background-size={lens.size}
    style:background-position={lens.position}
  ></div>
{/if}

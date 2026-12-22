<script lang="ts">
  import '@/styles/page-flip.css'

  import type {
    PageFlip,
    PageFlipOrientation,
    PageFlipState,
  } from 'page-flip/dist/js/page-flip.module.js'
  import { onMount, tick, untrack } from 'svelte'

  import SampleLoupeIcon from '@/components/sample/SampleLoupeIcon.svelte'
  import SampleStep from '@/components/sample/SampleStep.svelte'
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
  }: Props = $props()

  const SHEETS = 6
  const TOOL_BUTTON_CLASS =
    'group/loupe font-alt text-brand-first-500 inline-flex h-11 cursor-pointer items-center gap-2 self-center text-xs leading-none font-semibold tracking-wider uppercase focus-visible:outline-2 focus-visible:outline-offset-2'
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

  let sheetLayout: ((current: number) => void) | undefined
  let root = $state<HTMLDivElement>()
  let host = $state<HTMLDivElement>()
  let stageWidth = $state(0)
  let flip = $state<PageFlip>()
  let index = $state(untrack(() => pageIndex))
  let orientation = $state<PageFlipOrientation>('landscape')
  let targetIndex = $state<number>()
  let pageWidth = $state(0)
  let flipState = $state<PageFlipState>('read')
  let reducedMotion = $state(matches('(prefers-reduced-motion: reduce)'))
  let finePointer = $state(matches('(hover: hover) and (pointer: fine)'))
  let lensOn = $state(false)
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
  const shownIndex = $derived(targetIndex ?? index)
  const bookShift = $derived.by(() => {
    if (orientation === 'portrait') {
      return 0
    }
    if (shownIndex === 0) {
      return -pageWidth / 2
    }
    return shownIndex >= lastIndex ? pageWidth / 2 : 0
  })
  const atStart = $derived(index <= 0)
  const atEnd = $derived(index >= lastIndex)
  const visible = $derived.by(() => {
    if (orientation === 'portrait' || index === 0 || index >= lastIndex) {
      return [slots[index]]
    }
    return [slots[index], slots[index + 1]]
  })
  const label = $derived(
    index >= lastIndex ? 'zadní strana obálky' : describeVisiblePages(visible, pageCount),
  )

  const pageAlt = (page: SampleViewPage) =>
    page.number === undefined ? `Obálka knihy ${title}` : `Strana ${String(page.number)}`

  const createSheets = (wrapper: Element, root: HTMLElement) => {
    const layer = document.createElement('div')
    layer.setAttribute('aria-hidden', 'true')
    layer.className = 'pointer-events-none absolute inset-0'
    const makeSide = () =>
      Array.from({ length: SHEETS }, () => {
        const sheet = document.createElement('span')
        sheet.className =
          'absolute border border-brand-first-300/70 bg-paper shadow-[0_1px_2px_rgba(0,0,0,0.15)] motion-safe:transition-[transform,opacity] motion-safe:duration-500'
        layer.prepend(sheet)
        return sheet
      })
    const left = makeSide()
    const right = makeSide()
    wrapper.prepend(layer)
    const place = (sheets: HTMLElement[], count: number, side: -1 | 1, box: DOMRect) => {
      const step = root.clientWidth < 500 ? 2 : 3
      sheets.forEach((sheet, position) => {
        const depth = position + 1
        sheet.style.width = `${String(box.width)}px`
        sheet.style.height = `${String(box.height)}px`
        sheet.style.top = `${String(box.top)}px`
        sheet.style.left = `${String(box.left)}px`
        sheet.style.opacity = depth <= count ? '1' : '0'
        sheet.style.transform =
          depth <= count
            ? `translate(${String(side * depth * step)}px, ${String(depth * step * 0.4)}px)`
            : 'none'
      })
    }
    const layout = (current: number) => {
      const visibleItems = [...root.querySelectorAll<HTMLElement>('.stf__item')].filter(
        (item) => item.style.display !== 'none',
      )
      const first = visibleItems[0]
      if (!first) {
        return
      }
      const wrapperRect = wrapper.getBoundingClientRect()
      const rects = visibleItems.map((item) => item.getBoundingClientRect())
      const minLeft = Math.min(...rects.map((rect) => rect.left)) - wrapperRect.left
      const maxRight = Math.max(...rects.map((rect) => rect.right)) - wrapperRect.left
      const top = first.getBoundingClientRect().top - wrapperRect.top
      const pageBox = first.getBoundingClientRect()
      const progress = lastIndex > 0 ? current / lastIndex : 0
      const leftCount = Math.round(progress * SHEETS)
      place(left, leftCount, -1, new DOMRect(minLeft, top, pageBox.width, pageBox.height))
      place(
        right,
        SHEETS - leftCount,
        1,
        new DOMRect(maxRight - pageBox.width, top, pageBox.width, pageBox.height),
      )
    }
    return layout
  }

  const createPageElement = (slot: SampleSlot, position: number) => {
    const element = document.createElement('div')
    element.className = 'bg-paper relative overflow-hidden bg-(image:--paper-image)'
    element.dataset.density = position === 0 || position === lastIndex ? 'hard' : 'soft'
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
    if (position > 0 && position < lastIndex) {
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
    targetIndex = undefined
    orientation = instance.getOrientation()
    pageWidth = instance.getBoundsRect().pageWidth
    sheetLayout?.(index)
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

  const getNeighbourIndex = (direction: 'next' | 'prev') => {
    if (orientation === 'portrait') {
      return Math.min(lastIndex, Math.max(0, index + (direction === 'next' ? 1 : -1)))
    }
    if (direction === 'next') {
      return index === 0 ? 1 : Math.min(lastIndex, index + 2)
    }
    return index >= lastIndex ? Math.max(0, lastIndex - 2) : Math.max(0, index - 2)
  }

  const go = (direction: 'next' | 'prev') => {
    if (!flip) {
      return
    }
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
    targetIndex = getNeighbourIndex(direction)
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
      jump(lastIndex)
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    downAt = { x: event.clientX, y: event.clientY }
  }

  const onClick = (event: MouseEvent) => {
    if (modal || !onzoom) {
      return
    }
    const moved = downAt
      ? Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y)
      : 0
    if (moved < CLICK_TOLERANCE_PX) {
      onzoom()
    }
  }

  const onPointerMove = (event: PointerEvent) => {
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

  $effect(() => {
    const container = host
    if (!container || !active) {
      return
    }
    const element = document.createElement('div')
    element.style.width = '100%'
    element.style.height = '100%'
    container.append(element)
    const isModal = modal
    const reduced = reducedMotion
    const startPage = untrack(() => pageIndex)
    const pages = slots.map(createPageElement)
    let disposed = false
    let instance: PageFlip | undefined
    let observer: ResizeObserver | undefined
    void import('page-flip/dist/js/page-flip.module.js').then(({ PageFlip: Book }) => {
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
        showPageCorners: !reduced,
        useMouseEvents: !reduced,
        disableFlipByClick: !isModal,
      })
      created.loadFromHTML(pages)
      const wrapper = element.querySelector('.stf__wrapper')
      if (wrapper) {
        sheetLayout = createSheets(wrapper, element)
      }
      created.on('flip', (event) => {
        index = event.data
        pageIndex = event.data
        targetIndex = undefined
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
        pageWidth = created.getBoundsRect().pageWidth
        sheetLayout?.(index)
      })
      observer.observe(element)
      instance = created
      flip = created
      syncFromFlip(created)
    })
    return () => {
      disposed = true
      observer?.disconnect()
      instance?.destroy()
      element.remove()
      sheetLayout = undefined
      flip = undefined
    }
  })

  $effect(() => {
    if (flip) {
      flip.getSettings().showPageCorners = !reducedMotion && !lensOn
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
        !modal && onzoom && 'cursor-zoom-in',
      ]}
      style:--book-shift={`${String(bookShift)}px`}
      style:aspect-ratio={modal ? undefined : inlineRatio}
      style:width={modal ? undefined : inlineWidth}
      onpointerdown={onPointerDown}
      onclick={onClick}
      onpointermove={onPointerMove}
      onpointerleave={() => (lens = undefined)}
    ></div>
  </div>
  <div
    data-keep
    class={[
      'items-center',
      modal
        ? 'flex justify-center gap-3 pt-4 pb-1 min-sm:gap-14'
        : 'mt-5 grid grid-cols-[1fr_auto_1fr] gap-4 [&>:first-child]:justify-self-start [&>:last-child]:justify-self-end',
    ]}
  >
    <SampleStep
      direction="prev"
      hidden={atStart}
      onstep={() => {
        go('prev')
      }}
    />
    {#if !modal && onzoom}
      <button
        type="button"
        bind:this={zoomButton}
        class={TOOL_BUTTON_CLASS}
        onclick={onzoom}
      >
        <SampleLoupeIcon plus />
        <span>Zvětšit</span>
      </button>
    {/if}
    {#if modal && finePointer}
      <button
        type="button"
        aria-pressed={lensOn}
        class={TOOL_BUTTON_CLASS}
        onclick={() => {
          lensOn = !lensOn
          lens = undefined
        }}
      >
        <SampleLoupeIcon />
        <span>Lupa</span>
        <span
          aria-hidden="true"
          class="relative block h-4 w-7 rounded-full border border-current"
        >
          <span
            class={[
              'absolute top-0.5 block size-2.5 rounded-full bg-current motion-safe:transition-[left]',
              lensOn ? 'left-3.5' : 'left-0.5',
            ]}
          ></span>
        </span>
      </button>
    {/if}
    <SampleStep
      direction="next"
      hidden={atEnd}
      onstep={() => {
        go('next')
      }}
    />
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

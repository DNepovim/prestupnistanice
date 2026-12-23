<script lang="ts">
  import { flushSync, onDestroy } from 'svelte'

  type PopupBook = {
    title: string
    href: string
    src: string
    width: number
    height: number
    date: string
    color: string
    coAuthors?: string
  }

  type Item = {
    role: string
    text: string
    joiner: string
    trailing: string
    label: string
    books: PopupBook[]
  }

  type Props = {
    items: Item[]
  }

  type Side = 'right' | 'below' | 'above'

  type Point = { x: number; y: number }

  type Viewport = { left: number; top: number; right: number; bottom: number }

  type Placement = {
    left: number
    top: number
    width: number
    maxHeight: number
    side: Side
    arrow: number
    bridge: { left: number; top: number; width: number; height: number }
  }

  const { items }: Props = $props()

  const COLUMN_COUNTS = [1, 2, 3, 4] as const

  const POPUP_LAYOUTS = {
    1: { rem: 14.5, grid: 'grid-cols-1' },
    2: { rem: 14.5, grid: 'grid-cols-2' },
    3: { rem: 21.75, grid: 'grid-cols-3' },
    4: { rem: 29, grid: 'grid-cols-4 @max-[27rem]:grid-cols-3 @max-[22rem]:grid-cols-2' },
  } as const

  const HIDDEN_SHIFT = {
    right: '-translate-x-2',
    below: '-translate-y-2',
    above: 'translate-y-2',
  } as const satisfies Record<Side, string>

  const getLayout = (bookCount: number) =>
    POPUP_LAYOUTS[COLUMN_COUNTS[Math.min(bookCount, COLUMN_COUNTS.length) - 1] ?? 1]

  const VIEWPORT_MARGIN = 12
  const SIDE_GAP = 12
  const STACKED_GAP = 10
  const ARROW_EDGE = 18
  const ARROW_REACH = 200
  const CLOSE_DELAY_MS = 300
  const TRANSIT_GRACE_MS = 450
  const INTENT_DELAY_MS = 40
  const TRANSIT_WAIT_MS = 130
  const EAGER_COVERS = 8

  let openRole = $state<string | undefined>()
  let placement = $state<Placement | undefined>()
  let isShown = $state(false)
  let isSwitching = $state(false)
  let isRestoringFocus = false
  let isPointerInside = false
  let hoverRole: string | undefined
  let lastPoint: Point | undefined
  let exitPoint: Point | undefined
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  let switchTimer: ReturnType<typeof setTimeout> | undefined
  let settleTimer: ReturnType<typeof setTimeout> | undefined
  const wrappers: Partial<Record<string, HTMLElement>> = {}
  const popups: Partial<Record<string, HTMLElement>> = {}

  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(value, max))

  const getRootFontSize = () =>
    Number.parseFloat(window.getComputedStyle(document.documentElement).fontSize)

  const clearTimers = () => {
    clearTimeout(closeTimer)
    clearTimeout(switchTimer)
    clearTimeout(settleTimer)
  }

  onDestroy(clearTimers)

  $effect(() => {
    const visual = window.visualViewport
    visual?.addEventListener('resize', replace)
    visual?.addEventListener('scroll', replace)
    return () => {
      visual?.removeEventListener('resize', replace)
      visual?.removeEventListener('scroll', replace)
    }
  })

  const close = () => {
    clearTimers()
    exitPoint = undefined
    isSwitching = false
    openRole = undefined
    placement = undefined
    isShown = false
  }

  const scheduleClose = () => {
    clearTimeout(closeTimer)
    closeTimer = setTimeout(close, CLOSE_DELAY_MS)
  }

  const cross = (a: Point, b: Point, c: Point) =>
    (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)

  const isInsideTriangle = (point: Point, a: Point, b: Point, c: Point) => {
    const signs = [cross(a, b, point), cross(b, c, point), cross(c, a, point)]
    return signs.every((value) => value >= 0) || signs.every((value) => value <= 0)
  }

  const getNearEdge = (rect: DOMRect, side: Side): [Point, Point] =>
    ({
      right: [
        { x: rect.left, y: rect.top },
        { x: rect.left, y: rect.bottom },
      ],
      below: [
        { x: rect.left, y: rect.top },
        { x: rect.right, y: rect.top },
      ],
      above: [
        { x: rect.left, y: rect.bottom },
        { x: rect.right, y: rect.bottom },
      ],
    })[side] satisfies [Point, Point]

  const getViewport = () => {
    const visual = window.visualViewport
    const left = visual?.offsetLeft ?? 0
    const top = visual?.offsetTop ?? 0
    return {
      left,
      top,
      right: left + (visual?.width ?? document.documentElement.clientWidth),
      bottom: top + (visual?.height ?? document.documentElement.clientHeight),
    }
  }

  const computeWidth = (
    item: Item,
    wrapper: HTMLElement,
    itemRect: DOMRect,
    viewport: Viewport,
  ) => {
    const rootFont = getRootFontSize()
    const desired = getLayout(item.books.length).rem * rootFont
    const columnRight = wrapper.closest('aside')?.getBoundingClientRect().right
    const spaceRight =
      viewport.right - (columnRight ?? itemRect.right) - SIDE_GAP - VIEWPORT_MARGIN
    const fitsRight =
      columnRight !== undefined && spaceRight >= POPUP_LAYOUTS[1].rem * rootFont
    return {
      fitsRight,
      columnRight: columnRight ?? itemRect.right,
      width: fitsRight
        ? Math.min(desired, spaceRight)
        : Math.min(desired, viewport.right - viewport.left - 2 * VIEWPORT_MARGIN),
    }
  }

  const place = (role: string) => {
    const item = items.find((candidate) => candidate.role === role)
    const wrapper = wrappers[role]
    const itemRect = wrapper?.querySelector('button')?.getBoundingClientRect()
    if (!item || !wrapper || !itemRect) {
      return
    }
    const viewport = getViewport()
    const { fitsRight, columnRight, width } = computeWidth(
      item,
      wrapper,
      itemRect,
      viewport,
    )
    const fullHeight = viewport.bottom - viewport.top - 2 * VIEWPORT_MARGIN
    flushSync(() => {
      placement = {
        left: 0,
        top: 0,
        width,
        maxHeight: fullHeight,
        side: 'right',
        arrow: ARROW_EDGE,
        bridge: { left: 0, top: 0, width: 0, height: 0 },
      }
    })
    const naturalHeight = popups[role]?.offsetHeight ?? fullHeight
    if (fitsRight) {
      const left = columnRight + SIDE_GAP
      const height = Math.min(naturalHeight, fullHeight)
      const top = clamp(
        itemRect.top - SIDE_GAP,
        viewport.top + VIEWPORT_MARGIN,
        viewport.bottom - VIEWPORT_MARGIN - height,
      )
      placement = {
        left,
        top,
        width,
        maxHeight: fullHeight,
        side: 'right',
        arrow: clamp(
          itemRect.top + itemRect.height / 2 - top,
          ARROW_EDGE,
          height - ARROW_EDGE,
        ),
        bridge: { left: 0, top: 0, width: 0, height: 0 },
      }
      return
    }
    const spaceBelow = viewport.bottom - itemRect.bottom - STACKED_GAP - VIEWPORT_MARGIN
    const spaceAbove = itemRect.top - viewport.top - STACKED_GAP - VIEWPORT_MARGIN
    const side: Side =
      naturalHeight <= spaceBelow ||
      (naturalHeight > spaceAbove && spaceBelow >= spaceAbove)
        ? 'below'
        : 'above'
    const maxHeight = Math.min(fullHeight, side === 'below' ? spaceBelow : spaceAbove)
    const height = Math.min(naturalHeight, maxHeight)
    const left = clamp(
      itemRect.left,
      viewport.left + VIEWPORT_MARGIN,
      viewport.right - VIEWPORT_MARGIN - width,
    )
    placement = {
      left,
      top:
        side === 'below'
          ? itemRect.bottom + STACKED_GAP
          : itemRect.top - STACKED_GAP - height,
      width,
      maxHeight,
      side,
      arrow: clamp(
        itemRect.left + Math.min(itemRect.width, ARROW_REACH) / 2 - left,
        ARROW_EDGE,
        width - ARROW_EDGE,
      ),
      bridge: {
        left: 0,
        top: side === 'below' ? -STACKED_GAP : height,
        width,
        height: STACKED_GAP,
      },
    }
  }

  const open = (role: string) => {
    clearTimers()
    if (openRole === role) {
      return
    }
    exitPoint = undefined
    isSwitching = openRole !== undefined
    openRole = role
    isShown = isSwitching
    place(role)
    window.requestAnimationFrame(() => {
      isShown = openRole === role
    })
  }

  const replace = () => {
    if (openRole !== undefined) {
      place(openRole)
    }
  }

  const isHeadingToPopup = (point: Point) => {
    const popup = openRole === undefined ? undefined : popups[openRole]
    if (!popup || !placement || !exitPoint || !lastPoint) {
      return false
    }
    const rect = popup.getBoundingClientRect()
    const [edgeA, edgeB] = getNearEdge(rect, placement.side)
    return (
      getDistanceToRect(point, rect) < getDistanceToRect(lastPoint, rect) &&
      isInsideTriangle(point, exitPoint, edgeA, edgeB)
    )
  }

  const scheduleSwitch = (role: string, delay: number) => {
    clearTimeout(settleTimer)
    settleTimer = setTimeout(() => {
      if (hoverRole === role && openRole !== role) {
        open(role)
      }
    }, delay)
  }

  const onItemPointerEnter = (role: string, event: PointerEvent) => {
    if (event.pointerType !== 'mouse') {
      return
    }
    hoverRole = role
    if (openRole === role) {
      clearTimeout(closeTimer)
      clearTimeout(settleTimer)
      exitPoint = undefined
      return
    }
    if (openRole === undefined) {
      open(role)
      return
    }
    scheduleSwitch(
      role,
      isHeadingToPopup({ x: event.clientX, y: event.clientY })
        ? TRANSIT_WAIT_MS
        : INTENT_DELAY_MS,
    )
  }

  const onItemPointerLeave = (role: string, event: PointerEvent) => {
    if (event.pointerType === 'mouse' && hoverRole === role) {
      hoverRole = undefined
    }
  }

  const onWrapperPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      isPointerInside = true
    }
  }

  const onWrapperPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') {
      return
    }
    isPointerInside = false
    clearTimeout(switchTimer)
    exitPoint = { x: event.clientX, y: event.clientY }
    scheduleClose()
  }

  const getDistanceToRect = (point: Point, rect: DOMRect) =>
    Math.hypot(
      Math.max(rect.left - point.x, 0, point.x - rect.right),
      Math.max(rect.top - point.y, 0, point.y - rect.bottom),
    )

  const onDocumentPointerMove = (event: PointerEvent) => {
    const popup = openRole === undefined ? undefined : popups[openRole]
    if (event.pointerType !== 'mouse' || !popup || !placement) {
      return
    }
    const point = { x: event.clientX, y: event.clientY }
    const isHeading = exitPoint !== undefined && isHeadingToPopup(point)
    lastPoint = point
    if (isHeading) {
      if (hoverRole !== undefined && hoverRole !== openRole) {
        scheduleSwitch(hoverRole, TRANSIT_WAIT_MS)
      }
      clearTimeout(closeTimer)
      closeTimer = setTimeout(close, TRANSIT_GRACE_MS)
    }
  }

  const onPopupPointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      clearTimers()
      exitPoint = undefined
    }
  }

  const onPopupPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      scheduleClose()
    }
  }

  const onFocusOut = (event: FocusEvent, role: string) => {
    const wrapper = wrappers[role]
    if (
      isPointerInside ||
      (wrapper &&
        event.relatedTarget instanceof Node &&
        wrapper.contains(event.relatedTarget))
    ) {
      return
    }
    close()
  }

  const onItemClick = (event: MouseEvent, role: string) => {
    const isToggle =
      event.detail === 0 ||
      (event instanceof PointerEvent && event.pointerType !== 'mouse')
    if (openRole === role && isToggle) {
      close()
      return
    }
    open(role)
  }

  const onDocumentKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || openRole === undefined) {
      return
    }
    const wrapper = wrappers[openRole]
    const focusedItem =
      wrapper?.contains(document.activeElement) === true
        ? wrapper.querySelector('button')
        : null
    close()
    isRestoringFocus = true
    focusedItem?.focus()
    isRestoringFocus = false
  }

  const onDocumentPointerDown = (event: PointerEvent) => {
    const wrapper = openRole === undefined ? undefined : wrappers[openRole]
    if (wrapper && event.target instanceof Node && !wrapper.contains(event.target)) {
      close()
    }
  }
</script>

<svelte:document
  onpointerdown={onDocumentPointerDown}
  onpointermove={onDocumentPointerMove}
  onkeydown={onDocumentKeydown}
/>
<svelte:window onresize={replace} onscroll={replace} />

<p class="font-alt text-[0.95rem] leading-[1.9] font-medium text-black">
  {#each items as item, index (item.role)}
    {index > 0 ? ' ' : ''}<span class="whitespace-nowrap"
      >{item.joiner}<span
        bind:this={wrappers[item.role]}
        role="presentation"
        class="relative"
        onpointerenter={onWrapperPointerEnter}
        onpointerleave={onWrapperPointerLeave}
        onfocusin={(event) => {
          if (
            !isRestoringFocus &&
            event.target instanceof Element &&
            event.target.matches(':focus-visible')
          ) {
            open(item.role)
          }
        }}
        onfocusout={(event) => {
          onFocusOut(event, item.role)
        }}
      >
        <button
          type="button"
          aria-expanded={openRole === item.role}
          aria-controls={`role-books-${item.role}`}
          onpointerenter={(event) => {
            onItemPointerEnter(item.role, event)
          }}
          onpointerleave={(event) => {
            onItemPointerLeave(item.role, event)
          }}
          onclick={(event) => {
            onItemClick(event, item.role)
          }}
          class={[
            'decoration-brand-first-500 hover:bg-brand-first-500/10 focus-visible:outline-brand-first-500 inline cursor-pointer p-0 text-left [overflow-wrap:normal] underline decoration-dotted decoration-2 underline-offset-[0.28em] transition-colors hover:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none',
            openRole === item.role && 'bg-brand-first-500/10 decoration-solid',
          ]}>{item.text}</button
        >{#if openRole === item.role && placement}
          <span
            id={`role-books-${item.role}`}
            bind:this={popups[item.role]}
            role="group"
            aria-label={`Knihy: ${item.label}`}
            onpointerenter={onPopupPointerEnter}
            onpointerleave={onPopupPointerLeave}
            style={`left:${String(placement.left)}px;top:${String(placement.top)}px;width:${String(placement.width)}px;max-height:${String(placement.maxHeight)}px`}
            class={[
              '@container fixed z-40 flex flex-col border-2 border-black bg-white text-left text-[0.95rem] leading-[1.3] font-medium tracking-normal whitespace-normal text-black normal-case no-underline shadow-[0.5rem_0.5rem_0_var(--color-brand-second-200)] transition-[opacity,translate] duration-hover ease-hover motion-reduce:transition-none',
              isSwitching && 'transition-none',
              isShown
                ? 'translate-0 opacity-100'
                : ['opacity-0', HIDDEN_SHIFT[placement.side]],
            ]}
          >
            <span
              aria-hidden="true"
              style={`left:${String(placement.bridge.left)}px;top:${String(placement.bridge.top)}px;width:${String(placement.bridge.width)}px;height:${String(placement.bridge.height)}px`}
              class="absolute"
            ></span>
            <span
              aria-hidden="true"
              style={placement.side === 'right'
                ? `top:${String(placement.arrow)}px`
                : `left:${String(placement.arrow)}px`}
              class={[
                'absolute size-[0.9rem] border-2 border-black bg-white',
                placement.side === 'right' &&
                  '-left-[calc(0.45rem+2px)] -translate-y-1/2 -rotate-45 border-r-0 border-b-0',
                placement.side === 'below' &&
                  '-top-[calc(0.45rem+2px)] -translate-x-1/2 rotate-45 border-r-0 border-b-0',
                placement.side === 'above' &&
                  '-bottom-[calc(0.45rem+2px)] -translate-x-1/2 rotate-45 border-t-0 border-l-0',
              ]}
            ></span>
            <span
              class="bg-brand-second-100 relative shrink-0 border-b border-black px-3.5 py-2 text-[0.64rem] leading-[1.2] font-bold tracking-[0.1em] text-black uppercase"
              >{item.label}</span
            >
            <span
              role="list"
              class={[
                'grid min-h-0 flex-1 content-start overflow-y-auto overscroll-contain',
                getLayout(item.books.length).grid,
              ]}
            >
              {#each item.books as book, bookIndex (book.href)}
                <span
                  role="listitem"
                  style={`--c1:${book.color}`}
                  class="group/cell border-brand-first-300 relative grid content-start gap-1 border-r border-b border-dashed p-2"
                >
                  <span
                    class="relative grid h-[5.8rem] place-items-center bg-[color-mix(in_srgb,var(--c1)_9%,white)] before:absolute before:top-[0.2rem] before:left-[0.2rem] before:size-[0.45rem] before:border-t before:border-l before:border-black/50 before:content-[''] after:absolute after:right-[0.2rem] after:bottom-[0.2rem] after:size-[0.45rem] after:border-r after:border-b after:border-black/50 after:content-['']"
                  >
                    <img
                      src={book.src}
                      alt=""
                      width={book.width}
                      height={book.height}
                      loading={bookIndex < EAGER_COVERS ? 'eager' : 'lazy'}
                      decoding="async"
                      class="h-auto max-h-[4.8rem] w-auto max-w-[calc(100%-1rem)] shadow-[0.3rem_0.3rem_0_var(--c1)] outline outline-1 outline-black transition-[box-shadow,translate] duration-hover group-focus-within/cell:translate-x-[0.1rem] group-focus-within/cell:translate-y-[0.1rem] group-focus-within/cell:shadow-[0.14rem_0.14rem_0_var(--c1)] group-hover/cell:translate-x-[0.1rem] group-hover/cell:translate-y-[0.1rem] group-hover/cell:shadow-[0.14rem_0.14rem_0_var(--c1)] motion-reduce:transition-none"
                    />
                  </span>
                  <a
                    href={book.href}
                    class="font-head line-clamp-3 text-[0.74rem] leading-[1.12] font-extrabold tracking-[-0.005em] break-words text-black after:absolute after:inset-0 after:z-10 hover:underline focus-visible:outline-0 focus-visible:after:shadow-[inset_0_0_0_6px_white] focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-black"
                    >{book.title}</a
                  >
                  {#if book.coAuthors}
                    <span class="text-[0.64rem] leading-[1.25] italic"
                      >{book.coAuthors}</span
                    >
                  {/if}
                  <span
                    class="text-brand-first-700 text-[0.62rem] leading-[1.25] font-normal tracking-[0.04em] [font-variant-numeric:lining-nums]"
                    >{book.date}</span
                  >
                </span>
              {/each}
            </span>
            <span
              aria-hidden="true"
              class="bg-brand-first-50 h-2.5 shrink-0 border-t border-black"
            ></span>
          </span>
        {/if}</span
      >{item.trailing}</span
    >{/each}.
</p>

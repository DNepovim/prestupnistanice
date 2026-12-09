<script lang="ts">
  import { onDestroy, tick } from 'svelte'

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
    more: number
  }

  type Tone = 'black' | 'white'

  type Props = {
    items: Item[]
    headerTone: Tone
    footerTone: Tone
  }

  const { items, headerTone, footerTone }: Props = $props()

  const TONE_CLASSES = {
    black: 'text-black',
    white: 'text-white',
  } as const satisfies Record<Tone, string>

  const COLUMN_COUNTS = [1, 2, 3, 4] as const

  const POPUP_LAYOUTS = {
    1: {
      width: 'w-[min(14.5rem,calc(100vw-1.5rem))]',
      grid: 'grid-cols-1',
    },
    2: {
      width: 'w-[min(14.5rem,calc(100vw-1.5rem))]',
      grid: 'grid-cols-2',
    },
    3: {
      width: 'w-[min(21.75rem,calc(100vw-1.5rem))]',
      grid: 'grid-cols-3',
    },
    4: {
      width: 'w-[min(29rem,calc(100vw-1.5rem))]',
      grid: 'grid-cols-4 @max-[27rem]:grid-cols-3 @max-[22rem]:grid-cols-2',
    },
  } as const

  const getLayout = (bookCount: number) =>
    POPUP_LAYOUTS[COLUMN_COUNTS[Math.min(bookCount, COLUMN_COUNTS.length) - 1] ?? 1]

  const VIEWPORT_MARGIN = 12
  const CLOSE_DELAY_MS = 160
  const ARROW_EDGE = 16
  const ARROW_REACH = 200

  let openRole = $state<string | undefined>()
  let isPinned = $state(false)
  let isPlaced = $state(false)
  let shiftX = $state(0)
  let arrowX = $state(ARROW_EDGE)
  let isAbove = $state(false)
  let isRestoringFocus = false
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  const wrappers: Partial<Record<string, HTMLElement>> = {}
  const popups: Partial<Record<string, HTMLElement>> = {}

  onDestroy(() => {
    clearTimeout(closeTimer)
  })

  const cancelClose = () => {
    clearTimeout(closeTimer)
  }

  const close = () => {
    cancelClose()
    openRole = undefined
    isPinned = false
    isPlaced = false
  }

  const scheduleClose = () => {
    cancelClose()
    closeTimer = setTimeout(close, CLOSE_DELAY_MS)
  }

  const place = async (role: string) => {
    shiftX = 0
    isAbove = false
    isPlaced = false
    await tick()
    const popup = popups[role]
    const wrapper = wrappers[role]
    if (!popup || !wrapper) {
      return
    }
    const rect = popup.getBoundingClientRect()
    const wrapperRect = wrapper.getBoundingClientRect()
    const overflowRight =
      rect.right - (document.documentElement.clientWidth - VIEWPORT_MARGIN)
    const overflowLeft = VIEWPORT_MARGIN - rect.left
    shiftX = overflowRight > 0 ? -overflowRight : Math.max(overflowLeft, 0)
    isAbove =
      rect.bottom > window.innerHeight - VIEWPORT_MARGIN &&
      wrapperRect.top > rect.height + VIEWPORT_MARGIN
    arrowX = Math.max(
      ARROW_EDGE,
      Math.min(
        Math.min(wrapperRect.width, ARROW_REACH) / 2 - shiftX,
        rect.width - ARROW_EDGE,
      ),
    )
    isPlaced = true
  }

  const open = (role: string) => {
    cancelClose()
    if (openRole === role) {
      return
    }
    openRole = role
    isPinned = false
    void place(role)
  }

  const onPointerEnter = (role: string, event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      open(role)
    }
  }

  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !isPinned) {
      scheduleClose()
    }
  }

  const onFocusOut = (event: FocusEvent, role: string) => {
    const wrapper = wrappers[role]
    if (
      isPinned ||
      (wrapper &&
        event.relatedTarget instanceof Node &&
        wrapper.contains(event.relatedTarget))
    ) {
      return
    }
    close()
  }

  const onItemClick = (event: MouseEvent, role: string) => {
    const isTouch = event instanceof PointerEvent && event.pointerType === 'touch'
    if (openRole === role && (isPinned || isTouch)) {
      close()
      return
    }
    open(role)
    isPinned = true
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

<svelte:document onpointerdown={onDocumentPointerDown} onkeydown={onDocumentKeydown} />

<p class="font-alt text-[0.95rem] leading-[1.9] font-medium text-black">
  {#each items as item, index (item.role)}
    {index > 0 ? ' ' : ''}<span class="whitespace-nowrap"
      >{item.joiner}<span
        bind:this={wrappers[item.role]}
        role="presentation"
        class="relative"
        onpointerenter={(event) => {
          onPointerEnter(item.role, event)
        }}
        onpointerleave={onPointerLeave}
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
          onclick={(event) => {
            onItemClick(event, item.role)
          }}
          class={[
            'decoration-brand-first-500 hover:bg-brand-first-500/10 focus-visible:outline-brand-first-500 inline cursor-pointer p-0 text-left [overflow-wrap:normal] underline decoration-dotted decoration-2 underline-offset-[0.28em] transition-colors hover:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none',
            openRole === item.role && 'bg-brand-first-500/10 decoration-solid',
          ]}>{item.text}</button
        >{#if openRole === item.role}
          <span
            id={`role-books-${item.role}`}
            bind:this={popups[item.role]}
            role="group"
            aria-label={`Knihy: ${item.label}`}
            style={`transform:translateX(${String(shiftX)}px);--ax:${String(arrowX)}px`}
            class={[
              getLayout(item.books.length).width,
              '@container absolute left-0 z-40 block border-2 border-black bg-white text-left text-[0.95rem] leading-[1.3] font-medium tracking-normal whitespace-normal text-black normal-case no-underline shadow-[0.55rem_0.55rem_0_var(--color-brand-second-500)]',
              isAbove ? 'bottom-full mb-3' : 'top-full mt-3',
              !isPlaced && 'invisible',
            ]}
          >
            <span
              aria-hidden="true"
              class={[
                'absolute left-(--ax) size-[0.9rem] -translate-x-1/2 rotate-45 border-2 border-black',
                isAbove
                  ? '-bottom-[calc(0.45rem+2px)] border-t-0 border-l-0 bg-brand-first-700'
                  : '-top-[calc(0.45rem+2px)] border-r-0 border-b-0 bg-brand-second-500',
              ]}
            ></span>
            <span
              class={[
                'bg-brand-second-500 relative flex justify-between gap-4 border-b-2 border-black px-3.5 py-2 text-[0.64rem] leading-[1.2] font-bold tracking-[0.1em] uppercase',
                TONE_CLASSES[headerTone],
              ]}
            >
              <span>{item.label}</span>
              <span aria-hidden="true" class="[font-variant-numeric:lining-nums]"
                >{item.books.length}/{item.books.length + item.more}</span
              >
            </span>
            <span role="list" class={['grid', getLayout(item.books.length).grid]}>
              {#each item.books as book, index (book.href)}
                <span
                  role="listitem"
                  style={`--c1:${book.color}`}
                  class="group/cell border-brand-first-300 relative grid content-start gap-1 border-r border-b border-dashed p-2"
                >
                  <span
                    aria-hidden="true"
                    class="text-[0.62rem] leading-none font-bold tracking-[0.08em] [font-variant-numeric:lining-nums]"
                    >{String(index + 1).padStart(2, '0')}</span
                  >
                  <span
                    class="relative grid h-[5.8rem] place-items-center bg-[color-mix(in_srgb,var(--c1)_9%,white)] before:absolute before:top-[0.2rem] before:left-[0.2rem] before:size-[0.45rem] before:border-t before:border-l before:border-black/50 before:content-[''] after:absolute after:right-[0.2rem] after:bottom-[0.2rem] after:size-[0.45rem] after:border-r after:border-b after:border-black/50 after:content-['']"
                  >
                    <img
                      src={book.src}
                      alt=""
                      width={book.width}
                      height={book.height}
                      loading="eager"
                      decoding="async"
                      class="h-auto max-h-[4.8rem] w-auto max-w-[calc(100%-1rem)] shadow-[0.3rem_0.3rem_0_var(--c1)] outline outline-1 outline-black transition-[box-shadow,translate] duration-200 group-focus-within/cell:translate-x-[0.1rem] group-focus-within/cell:translate-y-[0.1rem] group-focus-within/cell:shadow-[0.14rem_0.14rem_0_var(--c1)] group-hover/cell:translate-x-[0.1rem] group-hover/cell:translate-y-[0.1rem] group-hover/cell:shadow-[0.14rem_0.14rem_0_var(--c1)] motion-reduce:transition-none"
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
                    class="border-brand-first-500 self-start border-b-2 pb-0.5 text-[0.66rem] leading-none font-semibold tracking-[0.06em] [font-variant-numeric:lining-nums]"
                    >{book.date}</span
                  >
                </span>
              {/each}
            </span>
            <span
              class={[
                'bg-brand-first-700 flex items-center justify-between gap-3 border-t-2 border-black px-3.5 py-2 text-[0.64rem] leading-[1.2] font-bold tracking-[0.1em] uppercase',
                TONE_CLASSES[footerTone],
              ]}
            >
              <span>{item.more > 0 ? `+ další ${String(item.more)}` : ''}</span>
              <span aria-hidden="true" class="pointer-coarse:hidden"
                >{isPinned ? 'Esc zavře' : 'Klik připne'}</span
              >
            </span>
          </span>
        {/if}</span
      >{item.trailing}</span
    >{/each}.
</p>

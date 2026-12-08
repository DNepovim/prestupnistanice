<script lang="ts">
  import { tick } from 'svelte'

  type PopupBook = {
    title: string
    href: string
    src: string
  }

  type Item = {
    role: string
    text: string
    separator: string
    href: string
    books: PopupBook[]
    more: number
  }

  type Props = {
    items: Item[]
  }

  const { items }: Props = $props()

  const VIEWPORT_MARGIN = 12
  const CLOSE_DELAY_MS = 160

  let openRole = $state<string | undefined>()
  let shiftX = $state(0)
  let isAbove = $state(false)
  let isRestoringFocus = false
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  const wrappers: Partial<Record<string, HTMLElement>> = {}
  const popups: Partial<Record<string, HTMLElement>> = {}

  const cancelClose = () => {
    clearTimeout(closeTimer)
  }

  const close = () => {
    cancelClose()
    openRole = undefined
  }

  const scheduleClose = () => {
    cancelClose()
    closeTimer = setTimeout(close, CLOSE_DELAY_MS)
  }

  const place = async (role: string) => {
    shiftX = 0
    isAbove = false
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
  }

  const open = (role: string) => {
    cancelClose()
    if (openRole === role) {
      return
    }
    openRole = role
    void place(role)
  }

  const onPointerEnter = (role: string, event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      open(role)
    }
  }

  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') {
      scheduleClose()
    }
  }

  const onFocusOut = (event: FocusEvent, role: string) => {
    const wrapper = wrappers[role]
    if (
      wrapper &&
      event.relatedTarget instanceof Node &&
      wrapper.contains(event.relatedTarget)
    ) {
      return
    }
    close()
  }

  const onLinkClick = (event: MouseEvent, role: string) => {
    const isTouch = event instanceof PointerEvent && event.pointerType === 'touch'
    if (!isTouch || openRole === role) {
      close()
      return
    }
    event.preventDefault()
    event.stopPropagation()
    open(role)
  }

  const onDocumentKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || openRole === undefined) {
      return
    }
    const wrapper = wrappers[openRole]
    const focusedLink =
      wrapper?.contains(document.activeElement) === true
        ? wrapper.querySelector('a')
        : null
    close()
    isRestoringFocus = true
    focusedLink?.focus()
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
  {#each items as item (item.role)}
    {item.separator}<span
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
      <a
        href={item.href}
        data-role-link
        onclickcapture={(event) => {
          onLinkClick(event, item.role)
        }}
        class="decoration-brand-first-500 hover:bg-brand-first-500/10 focus-visible:outline-brand-first-500 [overflow-wrap:normal] underline decoration-dotted decoration-2 underline-offset-[0.28em] transition-colors hover:decoration-solid focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
        >{item.text}</a
      >{#if openRole === item.role}
        <span
          bind:this={popups[item.role]}
          role="group"
          aria-label={`Knihy: ${item.text}`}
          style={`transform:translateX(${String(shiftX)}px)`}
          class={[
            'bg-paper border-brand-first-300 absolute left-0 z-40 block w-[min(19.5rem,calc(100vw-1.5rem))] border p-3 text-left shadow-[0_0.4rem_1.6rem_rgba(0,0,0,0.22)]',
            isAbove ? 'bottom-full mb-2' : 'top-full mt-2',
          ]}
        >
          <span role="list" class="grid grid-cols-4 items-start gap-x-2.5 gap-y-3">
            {#each item.books as book (book.href)}
              <span role="listitem" class="group/pop relative flex flex-col gap-1.5">
                <span class="flex h-[5.6rem] items-end">
                  <img
                    src={book.src}
                    alt=""
                    width="120"
                    loading="lazy"
                    decoding="async"
                    class="h-auto max-h-full w-auto max-w-full shadow-[0_0.15rem_0.6rem_rgba(0,0,0,0.2)] transition-transform duration-200 group-hover/pop:-translate-y-0.5 motion-reduce:transition-none"
                  />
                </span>
                <a
                  href={book.href}
                  class="font-head focus-visible:outline-brand-first-500 line-clamp-3 text-[0.72rem] leading-[1.15] font-extrabold break-words hyphens-auto text-black after:absolute after:inset-0 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {book.title}
                </a>
              </span>
            {/each}
          </span>
          <span
            class="border-brand-first-300/60 mt-3 flex items-baseline justify-between gap-3 border-t border-dashed pt-2 text-[0.65rem] leading-none tracking-[0.1em] uppercase"
          >
            <span>{item.more > 0 ? `+ další ${String(item.more)}` : ''}</span>
            <a
              href={item.href}
              data-role-link
              onclick={close}
              class="focus-visible:outline-brand-first-500 py-1 text-black underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Zobrazit v seznamu
            </a>
          </span>
        </span>
      {/if}</span
    >{/each}.
</p>

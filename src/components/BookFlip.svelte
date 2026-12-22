<script lang="ts">
  import { onMount, tick } from 'svelte'

  import Icon from '@/components/Icon.svelte'
  import SampleLoupeToggle from '@/components/sample/SampleLoupeToggle.svelte'
  import SampleViewer from '@/components/sample/SampleViewer.svelte'
  import { buildSlots, type SampleViewPage } from '@/utils/sampleSpread'

  type Author = {
    name: string
    portrait?: string
  }

  type Props = {
    cover: SampleViewPage
    pages: SampleViewPage[]
    title: string
    authors?: Author[]
    year?: number
    startsWithSpread?: boolean
  }

  const {
    cover,
    pages,
    title,
    authors = [],
    year,
    startsWithSpread = false,
  }: Props = $props()

  const MIN_INFO_SPACE_PX = 330
  const INFO_GAP_PX = 32
  const INFO_ENTER_MS = 520

  const slots = $derived(buildSlots(cover, pages, startsWithSpread))

  let pageIndex = $state(0)
  let open = $state(false)
  let lensOn = $state(false)
  let openFrom = $state<DOMRect>()
  let bookWidth = $state(0)
  let frameWidth = $state(0)
  let dialog = $state<HTMLDialogElement>()
  let infoElement = $state<HTMLElement>()
  let zoomButton = $state<HTMLButtonElement>()
  let finePointer = $state(false)
  let previousOverflow: string | undefined

  const infoBeside = $derived(
    bookWidth > 0 && (frameWidth - bookWidth) / 2 - INFO_GAP_PX >= MIN_INFO_SPACE_PX,
  )

  const lockScroll = () => {
    if (previousOverflow !== undefined) {
      return
    }
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }

  const unlockScroll = () => {
    if (previousOverflow === undefined) {
      return
    }
    document.body.style.overflow = previousOverflow
    previousOverflow = undefined
  }

  onMount(() => {
    finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    return unlockScroll
  })

  const playInfoEnter = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    infoElement?.animate(
      [
        { opacity: 0, transform: 'translateX(-3rem)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: INFO_ENTER_MS, delay: 160, easing: 'ease-out', fill: 'backwards' },
    )
  }

  const openModal = async (from?: DOMRect) => {
    if (open) {
      return
    }
    openFrom = from
    open = true
    await tick()
    lockScroll()
    dialog?.showModal()
    playInfoEnter()
  }

  const closeModal = () => {
    dialog?.close()
  }

  const onClose = () => {
    open = false
    lensOn = false
    openFrom = undefined
    unlockScroll()
    zoomButton?.focus()
  }

  const onBackdropClick = (event: MouseEvent) => {
    if (event.target instanceof Element && !event.target.closest('[data-keep]')) {
      closeModal()
    }
  }
</script>

{#if pages.length > 0}
  <SampleViewer
    {slots}
    pageCount={pages.length}
    {title}
    active={!open}
    bind:pageIndex
    bind:zoomButton
    onzoom={openModal}
  />
  <dialog
    bind:this={dialog}
    aria-label={`Ukázka z knihy ${title}`}
    class="animate-search-overlay bg-paper/97 m-0 size-full max-h-none max-w-none p-0 text-inherit backdrop:bg-transparent"
    onclose={onClose}
  >
    {#if open}
      <div
        class="bg-brand-second-100/20 pointer-events-none fixed inset-0"
        aria-hidden="true"
      ></div>
      <div
        role="presentation"
        class="relative flex size-full flex-col px-4 pt-4 pb-3 min-md:px-10"
        bind:clientWidth={frameWidth}
        onclick={onBackdropClick}
      >
        <div data-keep class="absolute top-4 right-4 z-10 flex items-center gap-2">
          {#if finePointer}
            <SampleLoupeToggle
              pressed={lensOn}
              ontoggle={() => {
                lensOn = !lensOn
              }}
            />
          {/if}
          <button
            type="button"
            class="text-brand-first-500 flex size-12 cursor-pointer items-center justify-center transition-transform hover:rotate-90 focus-visible:outline-2 motion-reduce:transition-none motion-reduce:hover:rotate-0"
            aria-label="Zavřít"
            onclick={closeModal}
          >
            <Icon name="x" class="text-3xl" />
          </button>
        </div>
        <header
          bind:this={infoElement}
          data-keep
          class={[
            infoBeside
              ? 'absolute top-1/2 z-10 w-[min(22rem,40vw)] -translate-y-1/2 text-right'
              : [
                  'mx-auto min-h-16 w-fit max-w-full shrink-0 px-14 pb-3 text-center min-md:px-40',
                  finePointer && 'max-md:pt-14',
                ],
          ]}
          style:right={infoBeside
            ? `calc(50% + ${String(bookWidth / 2 + INFO_GAP_PX)}px)`
            : undefined}
        >
          <h2
            class={[
              'font-head leading-tight text-balance',
              infoBeside ? 'text-5xl' : 'text-xl min-md:text-2xl',
            ]}
          >
            {title}
          </h2>
          <ul
            class={[
              'mt-2 flex flex-wrap gap-x-4 gap-y-2',
              infoBeside ? 'mt-5 flex-col items-end' : 'justify-center',
            ]}
          >
            {#each authors as author (author.name)}
              <li class="font-alt flex items-center gap-3 text-base italic">
                {#if author.portrait}
                  <img
                    src={author.portrait}
                    alt=""
                    width="40"
                    height="40"
                    class={[
                      'size-10 shrink-0 rounded-full object-cover',
                      infoBeside && 'order-2',
                    ]}
                  />
                {:else}
                  <span
                    aria-hidden="true"
                    class={[
                      'from-brand-first-200 to-brand-second-200 size-10 shrink-0 rounded-full bg-gradient-to-tr',
                      infoBeside && 'order-2',
                    ]}
                  ></span>
                {/if}
                <span>{author.name}</span>
              </li>
            {/each}
          </ul>
          {#if year}
            <p
              class={[
                'font-alt text-brand-first-500 text-sm tracking-wider',
                infoBeside ? 'mt-4' : 'mt-1',
              ]}
            >
              {year}
            </p>
          {/if}
        </header>
        {#if infoBeside}
          <div class="h-16 shrink-0"></div>
        {/if}
        <div class="min-h-0 min-w-0 flex-1">
          <SampleViewer
            {slots}
            pageCount={pages.length}
            {title}
            bind:pageIndex
            bind:bookWidth
            modal
            {lensOn}
            {openFrom}
          />
        </div>
      </div>
    {/if}
  </dialog>
{/if}

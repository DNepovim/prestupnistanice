<script lang="ts">
  import { onMount, tick } from 'svelte'

  import Icon from '@/components/Icon.svelte'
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

  const slots = $derived(buildSlots(cover, pages, startsWithSpread))

  let pageIndex = $state(0)
  let open = $state(false)
  let dialog = $state<HTMLDialogElement>()
  let zoomButton = $state<HTMLButtonElement>()
  let previousOverflow: string | undefined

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

  onMount(() => unlockScroll)

  const openModal = async () => {
    if (open) {
      return
    }
    open = true
    await tick()
    lockScroll()
    dialog?.showModal()
  }

  const closeModal = () => {
    dialog?.close()
  }

  const onClose = () => {
    open = false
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
        class="relative flex size-full flex-col px-4 pt-4 pb-3 min-md:px-10 min-[1100px]:flex-row min-[1100px]:items-stretch min-[1100px]:gap-10"
        onclick={onBackdropClick}
      >
        <button
          type="button"
          class="text-brand-first-500 absolute top-4 right-4 z-10 flex size-12 cursor-pointer items-center justify-center transition-transform hover:rotate-90 focus-visible:outline-2 motion-reduce:transition-none motion-reduce:hover:rotate-0"
          aria-label="Zavřít"
          onclick={closeModal}
        >
          <Icon name="x" class="text-3xl" />
        </button>
        <header
          data-keep
          class="mx-auto w-fit px-14 pb-3 text-center min-[1100px]:mx-0 min-[1100px]:flex min-[1100px]:w-[22rem] min-[1100px]:shrink-0 min-[1100px]:flex-col min-[1100px]:justify-center min-[1100px]:px-0 min-[1100px]:pb-0 min-[1100px]:text-right"
        >
          <h2
            class="font-head text-xl leading-tight text-balance min-md:text-2xl min-[1100px]:text-5xl"
          >
            {title}
          </h2>
          <ul
            class="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2 min-[1100px]:mt-5 min-[1100px]:flex-col min-[1100px]:items-end"
          >
            {#each authors as author (author.name)}
              <li class="font-alt flex items-center gap-3 text-base italic">
                {#if author.portrait}
                  <img
                    src={author.portrait}
                    alt=""
                    width="40"
                    height="40"
                    class="size-10 shrink-0 rounded-full object-cover min-[1100px]:order-2"
                  />
                {:else}
                  <span
                    aria-hidden="true"
                    class="from-brand-first-200 to-brand-second-200 size-10 shrink-0 rounded-full bg-gradient-to-tr min-[1100px]:order-2"
                  ></span>
                {/if}
                <span>{author.name}</span>
              </li>
            {/each}
          </ul>
          {#if year}
            <p
              class="font-alt text-brand-first-500 mt-1 text-sm tracking-wider min-[1100px]:mt-4"
            >
              {year}
            </p>
          {/if}
        </header>
        <div class="min-h-0 min-w-0 flex-1">
          <SampleViewer {slots} pageCount={pages.length} {title} bind:pageIndex modal />
        </div>
      </div>
    {/if}
  </dialog>
{/if}

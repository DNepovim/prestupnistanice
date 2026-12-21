<script lang="ts">
  import { tick } from 'svelte'

  import Icon from '@/components/Icon.svelte'
  import SampleViewer from '@/components/sample/SampleViewer.svelte'
  import { buildSlots, type SampleViewPage } from '@/utils/sampleSpread'

  type Props = {
    cover: SampleViewPage
    pages: SampleViewPage[]
    title: string
    startsWithSpread?: boolean
  }

  const { cover, pages, title, startsWithSpread = false }: Props = $props()

  const slots = $derived(buildSlots(cover, pages, startsWithSpread))

  let focusSlot = $state(1)
  let open = $state(false)
  let dialog = $state<HTMLDialogElement>()
  let zoomButton = $state<HTMLButtonElement>()
  let previousOverflow = ''

  const openModal = async () => {
    open = true
    await tick()
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog?.showModal()
  }

  const closeModal = () => {
    dialog?.close()
  }

  const onClose = () => {
    open = false
    document.body.style.overflow = previousOverflow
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
    bind:focusSlot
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
        class="relative size-full px-4 pt-4 pb-3 min-md:px-10"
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
        <SampleViewer {slots} pageCount={pages.length} {title} bind:focusSlot modal />
      </div>
    {/if}
  </dialog>
{/if}

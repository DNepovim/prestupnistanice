<script lang="ts">
  import 'iconify-icon'

  import type { SearchIndex } from '@/utils/search/types'

  import SearchModal from './SearchModal.svelte'

  export let data: SearchIndex
  export let label: string

  let isOpen = false
  let triggerEl: HTMLButtonElement | undefined

  const toggle = (is?: boolean) => {
    const next = is ?? !isOpen
    if (!next && isOpen) {
      triggerEl?.focus()
    }
    isOpen = next
  }
</script>

<button
  bind:this={triggerEl}
  onclick={() => {
    toggle(true)
  }}
  class="font-liga font-head relative cursor-pointer text-2xl text-inherit no-underline max-xl:tap-area"
  aria-label={label}
  aria-haspopup="dialog"
  aria-expanded={isOpen}
>
  <iconify-icon class="-mb-1" icon="ph:magnifying-glass" noobserver aria-hidden="true"
  ></iconify-icon>
  <span
    class="bg-current absolute bottom-0 left-0 h-[1px] w-0 transition-all duration-600 group-hover:w-full"
  ></span>
</button>

{#if isOpen}
  <SearchModal {data} {toggle} />
{/if}

<svelte:window
  onkeydown={(e: KeyboardEvent) => {
    if (e.key === 'k' && (e.ctrlKey || e.metaKey)) {
      toggle()
    }
    if (e.key === 'Escape') {
      toggle(false)
    }
  }}
/>

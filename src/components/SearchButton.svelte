<script lang="ts">
  import Icon from '@/components/Icon.svelte'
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
  class="group font-liga font-head relative cursor-pointer text-2xl text-inherit no-underline hover:text-brand-second-500 focus-visible:text-brand-second-500 max-xl:tap-area motion-safe:transition-colors motion-safe:duration-250 motion-safe:ease-out"
  aria-label={label}
  aria-haspopup="dialog"
  aria-expanded={isOpen}
>
  <Icon
    name="magnifying-glass"
    class="-mb-1 inline-block motion-safe:transition-transform motion-safe:duration-250 motion-safe:ease-out motion-safe:group-hover:-rotate-10 motion-safe:group-hover:scale-112 motion-safe:group-focus-visible:-rotate-10 motion-safe:group-focus-visible:scale-112"
  />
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

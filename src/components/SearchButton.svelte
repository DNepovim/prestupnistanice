<script lang="ts">
  import Icon from '@/components/Icon.svelte'
  import type { SearchIndex } from '@/utils/search/types'

  import SearchModal from './SearchModal.svelte'

  export let data: SearchIndex
  export let label: string

  const resultLines = [
    'top-[calc(50%-6px)] [@media(hover:hover)]:motion-safe:group-hover:delay-0 [@media(hover:hover)]:motion-safe:group-focus-visible:delay-0',
    'top-1/2 [@media(hover:hover)]:motion-safe:group-hover:delay-100 [@media(hover:hover)]:motion-safe:group-focus-visible:delay-100',
    'top-[calc(50%+6px)] [@media(hover:hover)]:motion-safe:group-hover:delay-200 [@media(hover:hover)]:motion-safe:group-focus-visible:delay-200',
  ]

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
  class="group font-liga font-head relative cursor-pointer text-2xl text-inherit no-underline max-xl:tap-area"
  aria-label={label}
  aria-haspopup="dialog"
  aria-expanded={isOpen}
>
  <Icon
    name="magnifying-glass"
    class="-mb-1 inline-block [@media(hover:hover)]:motion-safe:transition-transform [@media(hover:hover)]:motion-safe:duration-small [@media(hover:hover)]:motion-safe:ease-hover [@media(hover:hover)]:motion-safe:group-hover:-rotate-10 [@media(hover:hover)]:motion-safe:group-hover:scale-112 [@media(hover:hover)]:motion-safe:group-focus-visible:-rotate-10 [@media(hover:hover)]:motion-safe:group-focus-visible:scale-112"
  />
  {#each resultLines as position (position)}
    <span
      aria-hidden="true"
      class={[
        'pointer-events-none absolute left-[calc(100%+0.25rem)] h-px w-4 origin-left scale-x-0 bg-current opacity-30 max-lg:hidden',
        '[@media(hover:hover)]:motion-safe:transition-transform [@media(hover:hover)]:motion-safe:duration-small [@media(hover:hover)]:motion-safe:ease-hover [@media(hover:hover)]:motion-safe:group-hover:scale-x-100 [@media(hover:hover)]:motion-safe:group-focus-visible:scale-x-100',
        position,
      ]}
    ></span>
  {/each}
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

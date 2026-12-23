<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { fade, fly, slide } from 'svelte/transition'

  import Icon from '@/components/Icon.svelte'
  import { DURATION_SMALL_MS, easeHover } from '@/utils/motion'

  type NavItem = {
    link: string
    label: string
    lang?: string
  }

  export let navigations: NavItem[]
  export let buttonLabel: string
  export let navigationLabel: string

  const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce')
  const duration = (value: number) => (reducedMotion.current ? 0 : value)

  let isOpen = false
  let containerEl: HTMLElement | undefined

  const close = () => {
    isOpen = false
  }

  const onWindowPointerdown = (event: PointerEvent) => {
    if (!isOpen || !containerEl) return
    if (event.target instanceof Node && containerEl.contains(event.target)) return
    close()
  }
</script>

<svelte:window
  onkeydown={(event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      close()
    }
  }}
  onpointerdown={onWindowPointerdown}
/>

<div class="relative" bind:this={containerEl}>
  <button
    type="button"
    class="font-alt tap-area relative flex cursor-pointer items-center gap-2 text-xs tracking-wider text-inherit uppercase"
    aria-expanded={isOpen}
    aria-controls="mobile-menu"
    onclick={() => {
      isOpen = !isOpen
    }}
  >
    {buttonLabel}
    <Icon name={isOpen ? 'x' : 'list'} class="text-2xl" />
  </button>

  {#if isOpen}
    <nav
      id="mobile-menu"
      aria-label={navigationLabel}
      class="absolute top-full right-0 z-50 mt-3 flex min-w-48 flex-col rounded-md border border-black bg-white py-2 shadow-lg"
      transition:slide|global={{
        duration: duration(DURATION_SMALL_MS),
        easing: easeHover,
      }}
    >
      {#each navigations as item, index (item.link)}
        <a
          href={item.link}
          lang={item.lang}
          hreflang={item.lang}
          class="font-alt flex min-h-11 items-center px-5 py-2 text-black no-underline transition-colors hover:bg-black hover:text-white"
          onclick={close}
          in:fly|global={{
            y: -8,
            delay: duration(80 + index * 60),
            duration: duration(DURATION_SMALL_MS),
            easing: easeHover,
          }}
          out:fade|global={{ duration: duration(100) }}
        >
          {item.label}
        </a>
      {/each}
    </nav>
  {/if}
</div>

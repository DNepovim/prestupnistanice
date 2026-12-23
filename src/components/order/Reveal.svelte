<script lang="ts">
  import type { Snippet } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { slide } from 'svelte/transition'

  import { DURATION_PANEL_MS, easeHover } from '@/utils/motion'

  type Props = {
    open: boolean
    children: Snippet
  }

  const { open, children }: Props = $props()

  const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce')
</script>

{#if open}
  <div
    transition:slide={{
      duration: reducedMotion.current ? 0 : DURATION_PANEL_MS,
      easing: easeHover,
    }}
  >
    {@render children()}
  </div>
{/if}

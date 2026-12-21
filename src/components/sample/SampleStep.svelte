<script lang="ts">
  import type { TurnDirection } from '@/utils/sampleSpread'

  type Props = {
    direction: TurnDirection
    disabled: boolean
    onstep: () => void
  }

  const { direction, disabled, onstep }: Props = $props()

  const isPrev = $derived(direction === 'prev')
</script>

<button
  type="button"
  class={[
    'font-alt text-brand-first-500 group/step relative inline-flex min-h-11 min-w-11 cursor-pointer items-center text-xs font-semibold tracking-wider whitespace-nowrap uppercase focus-visible:outline-2 focus-visible:outline-offset-4 aria-disabled:cursor-not-allowed',
    isPrev ? 'pl-9' : 'pr-9',
  ]}
  aria-disabled={disabled}
  onclick={onstep}
>
  <span>{isPrev ? 'předchozí' : 'další'}</span><span class="sr-only"> strana</span>
  {#if disabled}
    <span aria-hidden="true" class="absolute inset-x-0 top-1/2 h-0.5 bg-current"></span>
  {:else}
    <span
      aria-hidden="true"
      class={[
        'absolute top-1/2 h-px w-6 bg-current transition-[width] duration-500 group-hover/step:w-full motion-reduce:transition-none',
        isPrev ? 'left-0' : 'right-0',
      ]}
    ></span>
    <span
      aria-hidden="true"
      class={[
        'absolute top-1/2 size-2 -translate-y-1/2 border-current',
        isPrev
          ? 'left-0 rotate-45 border-b border-l'
          : 'right-0 rotate-45 border-t border-r',
      ]}
    ></span>
  {/if}
</button>

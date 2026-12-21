<script lang="ts">
  type Props = {
    side: 'left' | 'right'
    count: number
    max: number
    single: boolean
  }

  const { side, count, max, single }: Props = $props()

  const sign = $derived(side === 'left' ? -1 : 1)
  const box = $derived(
    single ? 'left-0 w-full' : side === 'left' ? 'left-0 w-1/2' : 'left-1/2 w-1/2',
  )
  const depths = $derived(Array.from({ length: max }, (_, i) => max - i))
</script>

{#each depths as depth (depth)}
  <span
    aria-hidden="true"
    class={[
      'pointer-events-none absolute top-0 h-full border border-black/20 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.15)] motion-safe:transition-transform motion-safe:duration-500',
      box,
    ]}
    style:transform={depth <= count
      ? `translate(calc(var(--sheet-step) * ${String(sign * depth)}), calc(var(--sheet-step) * ${String(depth * 0.4)}))`
      : 'none'}
  ></span>
{/each}

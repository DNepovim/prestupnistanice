<script lang="ts">
  import { onMount } from 'svelte'

  import { getLowCount, isSoldOut, loadStock, stock } from '@/stores/stock'
  import { tp } from '@/utils/tp'

  type Props = {
    slug: string
    class?: string
  }

  const { slug, class: className }: Props = $props()

  const getStockLabel = (count: number | undefined) => {
    if (count === undefined) {
      return 'Vyprodáno'
    }
    return count === 1 ? 'Poslední kus' : `Posledních ${String(count)} kusů`
  }

  const lowCount = $derived(getLowCount($stock, slug))
  const soldOut = $derived(isSoldOut($stock, slug))
  const label = $derived(getStockLabel(lowCount))

  onMount(() => {
    void loadStock()
  })
</script>

{#if soldOut || lowCount !== undefined}
  <span
    class={[
      'font-alt inline-block border border-black px-2 py-1 text-[0.62rem] leading-none font-semibold tracking-[0.1em] whitespace-nowrap uppercase lining-nums',
      soldOut ? 'bg-black text-white' : 'bg-white text-black',
      className,
    ]}
  >
    {tp(label)}
  </span>
{/if}

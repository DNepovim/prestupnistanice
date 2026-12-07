<script lang="ts">
  import { onMount } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { fly } from 'svelte/transition'

  import Icon from '@/components/Icon.svelte'
  import StockTag from '@/components/StockTag.svelte'
  import { addToCart, cart } from '@/stores/cart'
  import { getMaxCount, isSoldOut, loadStock, stock } from '@/stores/stock'
  import { pluralize } from '@/utils/pluralize'

  type Props = {
    slug: string
    title: string
    class?: string
  }

  const { slug, title, class: className }: Props = $props()

  const UNITS = ['kniha', 'knihy', 'knih'] as const
  const MAX_BOOKS = 3

  let isMounted = $state(false)
  const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce')

  const count = $derived(
    isMounted ? ($cart.find((item) => item.slug === slug)?.count ?? 0) : 0,
  )
  const soldOut = $derived(isSoldOut($stock, slug))
  const isAtLimit = $derived(count >= getMaxCount($stock, slug))
  const amount = $derived(String(count))
  const unit = $derived(pluralize(count, UNITS).slice(`${amount} `.length))
  const countLabel = $derived(pluralize(count, UNITS))
  const books = $derived(
    Array.from({ length: Math.min(count, MAX_BOOKS) }, (_, index) => index),
  )
  const duration = (value: number) => (reducedMotion.current ? 0 : value)

  onMount(() => {
    isMounted = true
    void loadStock()
  })
</script>

{#if soldOut}
  <span
    class={[
      'font-alt relative z-10 inline-flex min-h-10 max-xl:min-h-11 items-center justify-center border border-black bg-white px-5 py-3 text-sm leading-none font-semibold tracking-[0.03em] whitespace-nowrap text-black',
      className,
    ]}
  >
    Vyprodáno<span class="sr-only">: {title}</span>
  </span>
{:else}
  <StockTag {slug} class="relative z-10" />
  <button
    type="button"
    disabled={isAtLimit}
    class={[
      'font-alt bg-brand-first-700 hover:bg-brand-first-800 focus-visible:outline-brand-first-500 relative z-10 inline-flex min-h-10 max-xl:min-h-11 cursor-pointer items-center justify-center gap-[0.3em] px-5 py-3 text-sm leading-none font-semibold tracking-[0.03em] whitespace-nowrap text-white transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-3 disabled:cursor-not-allowed disabled:bg-gray-600 disabled:hover:bg-gray-600',
      className,
    ]}
    aria-label={count > 0
      ? `${countLabel} v košíku, přidat další: ${title}`
      : `Přidat do košíku: ${title}`}
    onclick={() => {
      addToCart(slug)
    }}
  >
    <span class="relative inline-flex size-4 shrink-0" aria-hidden="true">
      <Icon name="shopping-cart" class="text-base" />
      <span
        class="absolute top-[29%] left-[32%] flex h-[22%] w-[44%] items-end justify-center gap-[12.5%]"
      >
        {#each books as book (book)}
          <span
            class="bg-brand-first-200 block h-full w-1/4 shrink-0"
            in:fly={{ y: -6, duration: duration(150) }}
          ></span>
        {/each}
      </span>
    </span>
    {#if count > 0}
      <span class="relative inline-grid overflow-hidden align-bottom">
        {#key amount}
          <span
            class="col-start-1 row-start-1"
            in:fly={{ y: 8, duration: duration(160) }}
            out:fly={{ y: -8, duration: duration(160) }}>{amount}</span
          >
        {/key}
      </span>
      <span class="relative inline-grid overflow-hidden align-bottom">
        {#key unit}
          <span
            class="col-start-1 row-start-1"
            in:fly={{ y: 8, duration: duration(180) }}
            out:fly={{ y: -8, duration: duration(180) }}>{unit}</span
          >
        {/key}
      </span>
      v košíku
    {:else}
      Přidat do košíku
    {/if}
  </button>
{/if}
<span role="status" aria-live="polite" class="sr-only">
  {count > 0 ? `${countLabel} v košíku` : ''}
</span>

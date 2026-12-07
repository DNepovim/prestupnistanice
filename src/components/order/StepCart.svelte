<script lang="ts">
  import Icon from '@/components/Icon.svelte'

  import StockTag from '@/components/StockTag.svelte'
  import { removeFromCart } from '@/stores/cart'
  import { isSoldOut, stock } from '@/stores/stock'
  import { formatPrice } from '@/utils/formatPrice'
  import type { OrderLine } from '@/utils/order/totals'
  import { tp } from '@/utils/tp'

  import ItemMarks from './ItemMarks.svelte'
  import QuantityField from './QuantityField.svelte'
  import { FIELD_ERROR } from './styles'

  type Props = {
    lines: OrderLine[]
    error?: string
  }

  const { lines, error }: Props = $props()
</script>

<ul class="grid auto-rows-fr px-2 pt-3">
  {#each lines as { book, count, total }, index (book.slug)}
    <li
      style={`--c1:${book.color}`}
      class="group/item relative grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 gap-y-3 px-3 py-4 not-first:border-t not-first:border-dashed not-first:border-gray-300 transition-colors focus-within:bg-[color-mix(in_srgb,var(--c1)_9%,transparent)] hover:bg-[color-mix(in_srgb,var(--c1)_9%,transparent)] min-sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] motion-reduce:transition-none"
    >
      <ItemMarks isFirst={index === 0} isLast={index === lines.length - 1} />
      <img
        src={book.cover}
        alt=""
        width="72"
        class="row-span-2 w-[4.5rem] self-start shadow-[0_0.2rem_0.9rem_rgba(0,0,0,0.18)] min-sm:row-span-1"
      />
      <div class="flex min-w-0 flex-col gap-1 pr-4">
        <h3
          class="font-head text-[1.6rem] leading-[1.05] font-extrabold text-black transition-colors group-focus-within/item:text-[color-mix(in_srgb,var(--c1),black_30%)] group-hover/item:text-[color-mix(in_srgb,var(--c1),black_30%)] motion-reduce:transition-none"
        >
          {tp(book.title)}
        </h3>
        <p class="font-alt text-[0.95rem] text-black italic">{tp(book.author)}</p>
        <StockTag slug={book.slug} class="mt-1 self-start" />
      </div>
      <div
        class="font-alt col-start-2 flex flex-wrap items-end justify-between gap-x-5 gap-y-2 min-sm:col-start-3 min-sm:h-full min-sm:flex-col min-sm:items-end min-sm:justify-between"
      >
        {#if isSoldOut($stock, book.slug)}
          <p class="text-[0.75rem] leading-snug text-black">
            {tp('Odeberte knihu z košíku.')}
          </p>
        {:else}
          <QuantityField slug={book.slug} title={book.title} {count} />
        {/if}
        <div class="flex flex-col items-end gap-1">
          <p
            class="font-head text-[2.1rem] leading-none font-extrabold text-black lining-nums"
          >
            {formatPrice(total)}
          </p>
          <p class="text-[0.75rem] leading-none text-black lining-nums">
            {formatPrice(book.price)}
            {tp('za kus')}
          </p>
        </div>
      </div>
      <button
        type="button"
        class="border-gray-300 text-black hover:border-error hover:bg-error focus-visible:border-error focus-visible:bg-error focus-visible:outline-error absolute top-0 right-0 z-10 flex size-6 max-xl:tap-area -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border bg-white text-[0.8rem] transition-colors hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
        aria-label={`${tp('Odebrat')}: ${book.title}`}
        onclick={() => {
          removeFromCart(book.slug)
        }}
      >
        <Icon name="trash" />
      </button>
    </li>
  {/each}
</ul>
{#if error !== undefined}
  <p id="f-cart" tabindex="-1" role="alert" class={[FIELD_ERROR, 'mt-3 px-5']}>
    {tp(error)}
  </p>
{/if}

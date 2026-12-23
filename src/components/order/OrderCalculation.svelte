<script lang="ts">
  import { DELIVERY_OPTIONS, PAYMENT_OPTIONS, PICKUP_LOCATIONS } from '@/configs/shipping'
  import { routes } from '@/routes'
  import { order, type OrderStep } from '@/stores/order'
  import { formatPrice } from '@/utils/formatPrice'
  import type { OrderTotals } from '@/utils/order/totals'
  import type { FieldKey } from '@/utils/order/validation'
  import { pluralize } from '@/utils/pluralize'
  import { tp } from '@/utils/tp'

  import { FIELD_LABELS } from './fieldLabels'
  import { STEP_VARS } from './stepVars'
  import { ERROR_BOX, PRIMARY_BUTTON, TEXT_BUTTON } from './styles'

  type Issue = {
    key: FieldKey
    message: string
  }

  type Props = {
    totals: OrderTotals
    issues: Issue[]
    isSubmitting: boolean
    submitError: string
    step: OrderStep
    onsubmit: () => void
    onfix: (key: FieldKey) => void
  }

  const { totals, issues, isSubmitting, submitError, step, onsubmit, onfix }: Props =
    $props()

  const BOOK_UNITS = ['kniha', 'knihy', 'knih'] as const

  const COLOR_TRANSITION =
    'transition-colors duration-panel motion-reduce:transition-none'

  const deliveryName = $derived(
    $order.delivery === null ? 'Zatím nevybráno' : DELIVERY_OPTIONS[$order.delivery].name,
  )
  const paymentName = $derived(
    $order.payment === null ? 'Zatím nevybráno' : PAYMENT_OPTIONS[$order.payment].name,
  )
  const handover = $derived(
    $order.delivery === 'osobni-prevzeti' && $order.pickupLocation !== null
      ? PICKUP_LOCATIONS[$order.pickupLocation]
      : $order.delivery === 'balikovna'
        ? $order.balikovnaPoint?.name
        : undefined,
  )
  const customer = $derived($order.customer)
  const contactLines = $derived(
    [
      `${customer.firstname} ${customer.surname}`.trim(),
      customer.email,
      customer.phone,
      [customer.street, `${customer.postcode} ${customer.city}`.trim()]
        .filter((part) => part.trim() !== '')
        .join(', '),
      customer.needsInvoice && customer.isCompany
        ? [customer.companyName, customer.ico === '' ? '' : `IČO ${customer.ico}`]
            .filter((part) => part !== '')
            .join(', ')
        : '',
    ].filter((line) => line !== ''),
  )
  const leader =
    'border-(--step)/60 min-w-2 flex-1 -translate-y-[0.2em] self-end border-b border-dotted'
</script>

<aside
  aria-labelledby="h-summary"
  class={[
    'flex flex-col gap-5 border-t-2 border-(--step) pt-6 min-lg:sticky min-lg:top-6 min-lg:self-start min-lg:border-t-0 min-lg:border-l min-lg:pt-0 min-lg:pl-6',
    COLOR_TRANSITION,
    STEP_VARS[step],
  ]}
>
  <h2
    id="h-summary"
    class={[
      'font-head text-[1.5rem] leading-[1.05] font-extrabold text-black',
      COLOR_TRANSITION,
    ]}
  >
    {tp('Souhrn')}
  </h2>

  <div class="font-alt flex flex-col gap-3 text-[0.8rem] leading-[1.3]">
    <dl class="flex flex-col gap-3">
      <div class="flex items-baseline gap-2">
        <dt class="min-w-0">{tp(pluralize(totals.booksCount, BOOK_UNITS))}</dt>
        <i class={[leader, COLOR_TRANSITION]} aria-hidden="true"></i>
        <dd class="font-head text-[0.9rem] font-bold whitespace-nowrap lining-nums">
          {formatPrice(totals.booksTotal)}
        </dd>
      </div>
      <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <dt class="min-w-0">{tp('Doprava')}</dt>
        <i class={[leader, COLOR_TRANSITION]} aria-hidden="true"></i>
        <dd class="font-head text-[0.9rem] font-bold whitespace-nowrap lining-nums">
          {formatPrice(totals.deliveryPrice)}
        </dd>
        <dd class="basis-full text-[0.75rem] text-black">{tp(deliveryName)}</dd>
        {#if handover !== undefined}
          <dd class="basis-full text-[0.75rem] text-black">{tp(handover)}</dd>
        {/if}
      </div>
      <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <dt class="min-w-0">{tp('Platba')}</dt>
        <i class={[leader, COLOR_TRANSITION]} aria-hidden="true"></i>
        <dd class="font-head text-[0.9rem] font-bold whitespace-nowrap lining-nums">
          {formatPrice(totals.paymentPrice)}
        </dd>
        <dd class="basis-full text-[0.75rem] text-black">{tp(paymentName)}</dd>
      </div>
      <div
        class={[
          'mt-4 flex items-baseline gap-2 text-[0.95rem] font-bold',
          COLOR_TRANSITION,
        ]}
      >
        <dt class="min-w-0">{tp('Celkem')}</dt>
        <i class={[leader, COLOR_TRANSITION]} aria-hidden="true"></i>
        <dd
          class="font-head text-[1.4rem] font-extrabold whitespace-nowrap text-black lining-nums"
          aria-live="polite"
        >
          {formatPrice(totals.total)}
        </dd>
      </div>
    </dl>
    <p class="text-[0.75rem] text-black">{tp('Nejsme plátci DPH.')}</p>
  </div>

  {#if contactLines.length > 0}
    <p class="font-display text-[0.8rem] leading-[1.5] text-black">
      {#each contactLines as line (line)}
        {tp(line)}<br />
      {/each}
    </p>
  {/if}

  {#if issues.length > 0}
    <div role="alert" class="border-error border-l-2 pl-3">
      <p
        class="font-alt text-error mb-2 text-[0.75rem] leading-none font-bold tracking-[0.1em] uppercase"
      >
        {tp('K opravě')} ({issues.length})
      </p>
      <ul class="flex flex-col gap-1.5">
        {#each issues as issue (issue.key)}
          <li>
            <button
              type="button"
              class={[TEXT_BUTTON, 'text-left']}
              onclick={() => {
                onfix(issue.key)
              }}
            >
              {tp(FIELD_LABELS[issue.key])}: {tp(issue.message)}
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <button
    type="button"
    class={[PRIMARY_BUTTON, 'w-[calc(100%-var(--print-offset-x,0.4rem))]']}
    aria-disabled={isSubmitting}
    aria-busy={isSubmitting ? 'true' : undefined}
    aria-label={isSubmitting ? tp('Odesílám…') : tp('Objednat s povinností platby')}
    onclick={() => {
      if (!isSubmitting) onsubmit()
    }}
  >
    {#if isSubmitting}
      {tp('Odesílám…')}
    {:else}
      <span class="block text-center text-lg leading-tight">{tp('Objednat')}</span>
      <span class="block text-center text-xs leading-tight font-normal">
        {tp('s povinností platby')}
      </span>
    {/if}
  </button>
  <p class="font-alt text-[0.8rem] leading-snug text-black">
    {tp(
      'Odesláním uzavíráte závaznou objednávku s povinností zaplatit celkovou cenu. Podrobnosti najdete v',
    )}
    <a
      href={routes.terms()}
      target="_blank"
      rel="noopener"
      class="underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
      >{tp('obchodních podmínkách')}<span class="sr-only"
        >, {tp('otevře se v novém okně')}</span
      ></a
    >.
  </p>
  {#if isSubmitting}
    <p role="status" class="font-alt text-(--step-ink) text-[0.8rem] leading-snug">
      {tp('Odesíláme objednávku, chvilku strpení.')}
    </p>
  {/if}
  {#if submitError !== ''}
    <p role="alert" class={ERROR_BOX}>{tp(submitError)}</p>
  {/if}
</aside>

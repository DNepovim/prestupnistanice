<script lang="ts">
  import CopyButton from '@/components/order/CopyButton.svelte'
  import PaymentQr from '@/components/order/PaymentQr.svelte'
  import {
    FUNDING_AMOUNT_PRESETS,
    FUNDING_DEFAULT_AMOUNT,
    FUNDING_MESSAGE_PREFIX,
  } from '@/configs/funding'
  import { BANK_ACCOUNT } from '@/consts'
  import { formatPrice } from '@/utils/formatPrice'
  import type { Funding } from '@/utils/getFunding'
  import { createSpayd } from '@/utils/payment/spayd'
  import { tp } from '@/utils/tp'

  import FundingCover from './FundingCover.svelte'

  type Props = {
    title: string
    funding: Funding
    cover: { src: string; width: number; height: number }
    idPrefix: string
  }

  const { title, funding, cover, idPrefix }: Props = $props()

  const LABEL =
    'font-alt text-[0.7rem] leading-[1.2] tracking-[0.06em] text-black uppercase'
  const VALUE = 'font-head text-[1.3rem] font-extrabold text-black lining-nums'
  const RULE = 'border-brand-first-300/60 border-t border-dashed'
  const SUB_HEADING = 'font-head text-[1.5rem] leading-[1.1] font-extrabold text-black'
  const FOCUS =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black'
  const NEAR_EDGE_PERCENT = 16

  const RAISED_ALIGN = {
    centre: '-translate-y-1/2',
    above: '-translate-y-full',
    below: 'translate-y-0',
  } as const satisfies Record<string, string>

  const raisedAlign = $derived(
    funding.fill >= 100 - NEAR_EDGE_PERCENT
      ? RAISED_ALIGN.below
      : funding.fill <= NEAR_EDGE_PERCENT
        ? RAISED_ALIGN.above
        : RAISED_ALIGN.centre,
  )

  let preset = $state<number | undefined>(FUNDING_DEFAULT_AMOUNT)
  let customValue = $state('')

  const customAmount = $derived(
    /^\d+$/.test(customValue.trim()) ? Number(customValue.trim()) : undefined,
  )
  const amount = $derived(
    preset ?? (customAmount !== undefined && customAmount > 0 ? customAmount : undefined),
  )
  const message = $derived(`${FUNDING_MESSAGE_PREFIX}: ${title}`)
  const qrPayload = $derived(createSpayd({ amount, message }))
  const qrAmountNote = $derived(
    amount === undefined ? 'částku zadáte v bance' : `částka ${formatPrice(amount)}`,
  )
  const remainingLine = $derived(
    funding.isDone
      ? funding.isEnded
        ? 'Cíl byl splněn.'
        : 'Cíl je splněný, přispět můžete dál.'
      : `Zbývá vybrat ${formatPrice(funding.remaining)}.`,
  )
</script>

<div class="@container font-alt flex flex-col gap-9 text-black">
  <header class="flex flex-col gap-2">
    <p class={LABEL}>{tp('Sbírka na vydání knihy')}</p>
    <h2
      id={`${idPrefix}-title`}
      class="font-head text-[2rem] leading-[1.06] font-extrabold tracking-[-0.02em] text-balance text-black @min-[34rem]:text-[2.5rem]"
    >
      {tp(`Podpořit vydání: ${title}`)}
    </h2>
  </header>

  <div class="grid gap-x-12 gap-y-6 @min-[36rem]:grid-cols-[auto_minmax(0,1fr)]">
    <div
      class="grid w-full max-w-full @min-[36rem]:w-fit grid-cols-[7rem_minmax(0,1fr)] pt-[2.8rem] pb-[1.6rem] @min-[22rem]:grid-cols-[9rem_14rem]"
    >
      <FundingCover
        src={cover.src}
        width={cover.width}
        height={cover.height}
        {title}
        {funding}
        imageClass="h-auto w-full"
      />
      <dl class="relative ml-[0.6rem] min-w-0">
        <div class="absolute top-0 left-0 h-0 w-full">
          <span
            class="absolute top-0 left-0 w-[1.2rem] border-t border-black"
            aria-hidden="true"
          ></span>
          <div class="absolute bottom-0 left-[1.5rem] -translate-y-px">
            <dt class={LABEL}>{tp('Potřebujeme')}</dt>
            <dd class={[VALUE, 'whitespace-nowrap']}>{formatPrice(funding.goal)}</dd>
          </div>
        </div>
        <div
          class="absolute left-0 h-0 w-full"
          style={`top:${String(100 - funding.fill)}%`}
        >
          <span
            class="absolute top-0 left-0 w-[1.2rem] border-t-2 border-black"
            aria-hidden="true"
          ></span>
          <div class={['absolute top-0 left-[1.5rem]', raisedAlign]}>
            <dt class={LABEL}>
              {tp(`Vybráno · ${String(funding.percent)} %`)}
            </dt>
            <dd class={[VALUE, 'whitespace-nowrap']}>{formatPrice(funding.raised)}</dd>
          </div>
        </div>
        <div class="absolute bottom-0 left-0 h-0 w-full">
          <span
            class="absolute top-0 left-0 w-[1.2rem] border-t border-black"
            aria-hidden="true"
          ></span>
          <div class="absolute top-0 left-[1.5rem] translate-y-px">
            <dt class="sr-only">{tp('Začátek')}</dt>
            <dd class={[VALUE, 'whitespace-nowrap']}>{formatPrice(0)}</dd>
          </div>
        </div>
      </dl>
    </div>

    <div class="flex min-w-0 flex-col justify-center gap-5">
      <p class="font-head text-[3rem] leading-none font-extrabold text-black lining-nums">
        {funding.isEnded && !funding.isDone
          ? tp('Sbírka skončila')
          : funding.isDone
            ? tp('Splněno')
            : tp(`${String(funding.percent)} %`)}
      </p>
      <p class="text-[0.95rem] leading-[1.5]">{tp(remainingLine)}</p>
      {#if funding.deadlineLabel !== undefined}
        <div class={[RULE, 'flex flex-col gap-1 pt-4']}>
          <p class={LABEL}>{tp('Termín sbírky')}</p>
          <p class={VALUE}>{tp(`do ${funding.deadlineLabel}`)}</p>
        </div>
      {/if}
    </div>
  </div>

  {#if funding.uses.length > 0}
    <section aria-labelledby={`${idPrefix}-uses`} class="flex flex-col gap-4">
      <h3 id={`${idPrefix}-uses`} class={SUB_HEADING}>{tp('Na co podpora půjde')}</h3>
      <ul class="flex flex-col">
        {#each funding.uses as use (use)}
          <li class={[RULE, 'py-3 text-[0.95rem] leading-[1.5]']}>{tp(use)}</li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if !funding.isEnded}
    <section aria-labelledby={`${idPrefix}-pay`} class="flex flex-col gap-6">
      <h3 id={`${idPrefix}-pay`} class={SUB_HEADING}>{tp('Jak přispět')}</h3>

      <fieldset class="flex flex-col gap-3">
        <legend class={[LABEL, 'mb-3']}>{tp('Částka podpory')}</legend>
        <div class="grid grid-cols-2 gap-2 @min-[28rem]:grid-cols-4">
          {#each FUNDING_AMOUNT_PRESETS as value (value)}
            <label class="relative block">
              <input
                type="radio"
                name={`${idPrefix}-amount`}
                {value}
                bind:group={preset}
                onchange={() => {
                  customValue = ''
                }}
                class="peer sr-only"
              />
              <span
                class="font-head peer-checked:bg-brand-first-700 flex min-h-11 items-center justify-center border border-black bg-white px-2 text-[1.1rem] font-extrabold text-black lining-nums before:mr-1 peer-checked:text-white peer-checked:before:content-['✓'] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-black"
              >
                {formatPrice(value)}
              </span>
            </label>
          {/each}
        </div>
        <label class="flex flex-wrap items-center gap-2 text-[0.95rem]">
          {tp('Vlastní částka')}
          <input
            type="text"
            inputmode="numeric"
            autocomplete="off"
            bind:value={customValue}
            oninput={() => {
              preset = undefined
            }}
            aria-describedby={`${idPrefix}-custom-hint`}
            class={[
              'min-h-11 w-32 border border-black bg-white px-3 text-base text-black',
              FOCUS,
            ]}
          />
          Kč
        </label>
        <p id={`${idPrefix}-custom-hint`} class="text-[0.8rem] leading-snug">
          {amount === undefined
            ? tp('Zadejte částku v celých korunách.')
            : tp(`K úhradě: ${formatPrice(amount)}.`)}
        </p>
      </fieldset>

      <div class="flex flex-wrap items-start gap-x-10 gap-y-6">
        <dl class="flex min-w-0 flex-1 basis-72 flex-col">
          <div class={[RULE, 'flex flex-wrap items-center justify-between gap-3 py-3']}>
            <div class="flex flex-col gap-1">
              <dt class={LABEL}>{tp('Číslo účtu')}</dt>
              <dd class={VALUE}>{BANK_ACCOUNT}</dd>
            </div>
            <CopyButton value={BANK_ACCOUNT} label="číslo účtu" />
          </div>
          <div class={[RULE, 'flex flex-wrap items-center justify-between gap-3 py-3']}>
            <div class="flex flex-col gap-1">
              <dt class={LABEL}>{tp('Částka')}</dt>
              <dd class={VALUE}>
                {amount === undefined ? tp('zadejte částku') : formatPrice(amount)}
              </dd>
            </div>
            {#if amount !== undefined}
              <CopyButton value={String(amount)} label="částku" />
            {/if}
          </div>
          <div
            class={[
              RULE,
              'border-brand-first-300/60 flex flex-wrap items-center justify-between gap-3 border-b py-3',
            ]}
          >
            <div class="flex min-w-0 flex-col gap-1">
              <dt class={LABEL}>{tp('Zpráva pro příjemce')}</dt>
              <dd class={[VALUE, 'text-[1.1rem]']}>{tp(message)}</dd>
            </div>
            <CopyButton value={message} label="zprávu pro příjemce" />
          </div>
        </dl>
        <PaymentQr
          payload={qrPayload}
          description={`QR kód pro platbu: ${qrAmountNote}`}
          `}
        />
      </div>
    </section>
  {/if}
</div>

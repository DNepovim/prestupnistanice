<script lang="ts">
  import type { Snippet } from 'svelte'

  import 'iconify-icon'

  import { formatPrice } from '@/utils/formatPrice'
  import type { Funding } from '@/utils/getFunding'
  import { tp } from '@/utils/tp'

  import FundingPanel from './FundingPanel.svelte'

  type Props = {
    slug: string
    title: string
    funding: Funding
    cover: { src: string; width: number; height: number }
    children?: Snippet
  }

  const { slug, title, funding, cover, children }: Props = $props()

  const LABEL =
    'font-alt text-[0.7rem] leading-[1.2] tracking-[0.1em] text-black uppercase'

  let dialogEl = $state<HTMLDialogElement>()
  let triggerEl = $state<HTMLButtonElement>()

  const stateLabel = $derived(funding.isDone ? 'Splněno' : undefined)
</script>

<div class="font-alt flex flex-col items-start gap-3 text-black">
  <p class={LABEL}>{tp('Sbírka na vydání')}</p>
  <p
    class="font-head text-[1.25rem] leading-[1.15] font-extrabold text-black lining-nums"
  >
    {formatPrice(funding.raised)}
    <span class="font-alt text-[0.8rem] font-semibold">
      {tp(`z ${formatPrice(funding.goal)}`)}
    </span>
  </p>
  <p class="text-[0.85rem] leading-snug font-semibold lining-nums">
    {tp(`${String(funding.percent)} % vybráno`)}{stateLabel === undefined
      ? ''
      : ` · ${tp(stateLabel)}`}
  </p>
  {#if funding.deadlineLabel !== undefined}
    <p class="text-[0.8rem] leading-snug">{tp(`do ${funding.deadlineLabel}`)}</p>
  {/if}
  {#if funding.isEnded}
    <p class="font-head text-[1.2rem] leading-none font-extrabold text-black">
      {tp('Sbírka skončila')}
    </p>
  {:else}
    <button
      type="button"
      bind:this={triggerEl}
      class="font-alt bg-brand-first-700 hover:bg-brand-first-800 focus-visible:outline-brand-first-500 relative z-10 inline-flex min-h-11 cursor-pointer items-center justify-center gap-[0.4em] px-5 py-3 text-sm leading-none font-semibold tracking-[0.03em] whitespace-nowrap text-white transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-3 motion-reduce:transition-none"
      aria-haspopup="dialog"
      aria-label={tp(`Podpořit vydání: ${title}`)}
      onclick={() => {
        dialogEl?.showModal()
      }}
    >
      <iconify-icon icon="ph:heart" class="text-base" aria-hidden="true" noobserver
      ></iconify-icon>
      {tp('Podpořit vydání')}
    </button>
  {/if}
</div>

{#if !funding.isEnded}
  <dialog
    bind:this={dialogEl}
    aria-labelledby={`${slug}-modal-title`}
    class="m-auto max-h-none w-[min(52rem,calc(100vw-3.5rem))] max-w-none overflow-visible border border-black bg-white p-0 text-black backdrop:bg-black/50"
    onclose={() => {
      triggerEl?.focus()
    }}
    onclick={(event) => {
      if (event.target instanceof HTMLDialogElement) {
        event.target.close()
      }
    }}
  >
    <button
      type="button"
      class="absolute top-0 right-0 z-10 flex size-11 translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-black bg-white text-black transition-colors hover:bg-black hover:text-white focus-visible:bg-black focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black motion-reduce:transition-none"
      aria-label={tp('Zavřít')}
      onclick={() => {
        dialogEl?.close()
      }}
    >
      <svg
        viewBox="0 0 16 16"
        class="size-4"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M3 3L13 13M13 3L3 13" />
      </svg>
    </button>
    <div
      class="max-h-[calc(100svh-3rem)] overflow-y-auto px-[1rem] py-[2rem] min-md:px-[2.4rem] min-md:py-[2.4rem]"
    >
      <FundingPanel idPrefix={`${slug}-modal`} {title} {funding} {cover} />
      {#if children}
        <div class="mt-8">
          {@render children()}
        </div>
      {/if}
    </div>
  </dialog>
{/if}

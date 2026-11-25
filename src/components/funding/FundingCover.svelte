<script lang="ts">
  import { formatPrice } from '@/utils/formatPrice'
  import type { Funding } from '@/utils/getFunding'
  import { tp } from '@/utils/tp'

  type Props = {
    src: string
    width: number
    height: number
    title: string
    funding: Funding
    imageClass: string
    showTag?: boolean
    class?: string
  }

  const {
    src,
    width,
    height,
    title,
    funding,
    imageClass,
    showTag = false,
    class: className,
  }: Props = $props()

  const MAX_PERCENT = 100

  const valueText = $derived(
    tp(
      `${funding.isDone ? 'Splněno: ' : ''}vybráno ${formatPrice(funding.raised)} z ${formatPrice(funding.goal)}, ${String(funding.percent)} %`,
    ),
  )
  const lineTop = $derived(`${String(MAX_PERCENT - funding.fill)}%`)
</script>

<div
  role="progressbar"
  aria-label={tp(`Průběh sbírky na vydání knihy ${title}`)}
  aria-valuemin={0}
  aria-valuemax={MAX_PERCENT}
  aria-valuenow={Math.min(MAX_PERCENT, funding.percent)}
  aria-valuetext={valueText}
  class={['relative inline-block max-w-full align-top', className]}
>
  <img
    {src}
    {width}
    {height}
    alt=""
    class={[
      'block shadow-[0_0.3rem_1.4rem_rgba(0,0,0,0.18)] [filter:grayscale(1)_contrast(0.85)_brightness(1.12)]',
      imageClass,
    ]}
  />
  <img
    {src}
    {width}
    {height}
    alt=""
    aria-hidden="true"
    class="absolute inset-0 size-full"
    style={`clip-path:inset(${lineTop} 0 0 0)`}
  />
  <span
    aria-hidden="true"
    class="pointer-events-none absolute -inset-x-[0.6rem] h-0 border-t-2 border-black"
    style={`top:${lineTop}`}
  ></span>
  {#if showTag}
    <span
      aria-hidden="true"
      class="font-head pointer-events-none absolute right-[0.4rem] -translate-y-1/2 border border-black bg-white px-[0.4rem] py-1 text-[0.8rem] leading-none font-extrabold whitespace-nowrap text-black lining-nums"
      style={`top:${lineTop}`}
    >
      {tp(`${String(funding.percent)} %`)}
    </span>
  {/if}
</div>

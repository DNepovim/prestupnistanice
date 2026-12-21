<script lang="ts">
  import Self from '@/components/sample/SampleLeafStrip.svelte'
  import type { SampleSlot } from '@/utils/sampleSpread'

  type Props = {
    index: number
    count: number
    rotate: number
    bend: number
    shade: number
    front: SampleSlot
    back: SampleSlot
    large: boolean
  }

  const { index, count, rotate, bend, shade, front, back, large }: Props = $props()

  const source = (page: NonNullable<SampleSlot>) => (large ? page.largeSrc : page.src)
</script>

<div
  class="absolute top-0 h-full origin-left [transform-style:preserve-3d]"
  style:left={index === 0 ? '0' : '100%'}
  style:width={index === 0 ? `${String(100 / count)}%` : '100%'}
  style:transform={`rotateY(${String(rotate)}deg)`}
>
  <div class="absolute inset-0 overflow-hidden [backface-visibility:hidden]">
    <div
      class="bg-paper absolute top-0 h-full bg-(image:--paper-image)"
      style:width={`${String(count * 100)}%`}
      style:left={`${String(-index * 100)}%`}
    >
      {#if front}
        <img
          src={source(front)}
          width={front.width}
          height={front.height}
          alt=""
          draggable="false"
          class="size-full bg-white object-cover"
        />
      {/if}
    </div>
    <div class="absolute inset-0 bg-black" style:opacity={shade}></div>
  </div>
  <div
    class="absolute inset-0 overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)]"
  >
    <div
      class="bg-paper absolute top-0 h-full bg-(image:--paper-image)"
      style:width={`${String(count * 100)}%`}
      style:left={`${String(-(count - 1 - index) * 100)}%`}
    >
      {#if back}
        <img
          src={source(back)}
          width={back.width}
          height={back.height}
          alt=""
          draggable="false"
          class="size-full bg-white object-cover"
        />
      {/if}
    </div>
    <div class="absolute inset-0 bg-black" style:opacity={shade}></div>
  </div>
  {#if index < count - 1}
    <Self index={index + 1} {count} rotate={bend} {bend} {shade} {front} {back} {large} />
  {/if}
</div>

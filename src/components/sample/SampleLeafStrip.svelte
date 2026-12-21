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
  class="absolute top-0 h-full origin-left [transform-style:preserve-3d] [will-change:transform]"
  style:left={index === 0 ? '0' : 'calc(100% - 1px)'}
  style:width={index === 0 ? `calc(${String(100 / count)}% + 1px)` : 'calc(100% + 1px)'}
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
          class={[
            'size-full',
            front.number === undefined ? 'object-contain' : 'bg-white object-cover',
          ]}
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
          class={[
            'size-full',
            back.number === undefined ? 'object-contain' : 'bg-white object-cover',
          ]}
        />
      {/if}
    </div>
    <div class="absolute inset-0 bg-black" style:opacity={shade}></div>
  </div>
  {#if index < count - 1}
    <Self index={index + 1} {count} rotate={bend} {bend} {shade} {front} {back} {large} />
  {/if}
</div>

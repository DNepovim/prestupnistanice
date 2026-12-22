<script lang="ts">
  import SampleLoupeIcon from '@/components/sample/SampleLoupeIcon.svelte'
  import SampleStep from '@/components/sample/SampleStep.svelte'

  type Props = {
    atStart: boolean
    atEnd: boolean
    onprev: () => void
    onnext: () => void
    zoomButton?: HTMLButtonElement
    onzoom?: () => void
  }

  let {
    atStart,
    atEnd,
    onprev,
    onnext,
    zoomButton = $bindable(),
    onzoom,
  }: Props = $props()
</script>

<div data-keep class="flex items-center justify-center gap-6 pt-4 min-sm:gap-14">
  <SampleStep direction="prev" hidden={atStart} onstep={onprev} />
  {#if onzoom}
    <button
      type="button"
      bind:this={zoomButton}
      class="group/loupe font-alt text-brand-first-500 inline-flex h-11 cursor-pointer items-center gap-2 self-center text-xs leading-none font-semibold tracking-wider uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
      onclick={onzoom}
    >
      <SampleLoupeIcon plus />
      <span>Zvětšit</span>
    </button>
  {/if}
  <SampleStep direction="next" hidden={atEnd} onstep={onnext} />
</div>

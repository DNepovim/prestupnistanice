<script lang="ts">
  import type { SampleViewPage } from '@/utils/sampleSpread'

  type Props = {
    page: SampleViewPage | undefined
    large: boolean
    alt: string
  }

  const { page, large, alt }: Props = $props()
</script>

{#if page}
  {#key large ? page.largeSrc : page.src}
    <img
      src={large ? page.largeSrc : page.src}
      width={page.width}
      height={page.height}
      {alt}
      draggable="false"
      class={[
        'size-full',
        page.number === undefined ? 'object-contain' : 'bg-white object-cover',
      ]}
    />
  {/key}
{/if}

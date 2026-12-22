<script lang="ts">
  import SampleLoupeIcon from '@/components/sample/SampleLoupeIcon.svelte'

  type Props = {
    pressed: boolean
    ontoggle: () => void
  }

  const { pressed, ontoggle }: Props = $props()
</script>

<button
  type="button"
  aria-pressed={pressed}
  class="group/loupe font-alt text-brand-first-500 inline-flex h-12 cursor-pointer items-center gap-2 text-xs leading-none font-semibold tracking-wider uppercase focus-visible:outline-2 focus-visible:outline-offset-2"
  onclick={ontoggle}
>
  <SampleLoupeIcon small />
  <span>Lupa</span>
  <span
    aria-hidden="true"
    class="relative block h-4 w-7 rounded-full border border-current"
  >
    <span
      class={[
        'absolute top-0.5 block size-2.5 rounded-full bg-current motion-safe:transition-[left]',
        pressed ? 'left-3.5' : 'left-0.5',
      ]}
    ></span>
  </span>
</button>

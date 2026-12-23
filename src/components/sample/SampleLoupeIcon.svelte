<script lang="ts">
  type Props = {
    plus?: boolean
    small?: boolean
  }

  const { plus = false, small = false }: Props = $props()
</script>

<svg
  viewBox="0 0 24 24"
  width={small ? '1.1rem' : '1.6rem'}
  height={small ? '1.1rem' : '1.6rem'}
  fill="none"
  stroke="currentColor"
  stroke-width="1.6"
  stroke-linecap="round"
  aria-hidden="true"
  class="overflow-visible"
>
  <circle
    cx="10"
    cy="10"
    r="7"
    class="origin-[10px_10px] motion-safe:transition-transform motion-safe:duration-small group-hover/loupe:motion-safe:scale-110"
  />
  <path
    d="M15.2 15.2 21 21"
    class="motion-safe:transition-transform motion-safe:duration-small group-hover/loupe:motion-safe:translate-x-0.5 group-hover/loupe:motion-safe:translate-y-0.5"
  />
  {#if plus}
    <path
      d="M10 7v6M7 10h6"
      class="origin-[10px_10px] motion-safe:transition-transform motion-safe:duration-small group-hover/loupe:motion-safe:scale-110"
    />
  {/if}
</svg>

<script lang="ts">
  import { ICON_PATHS, ICON_VIEW_BOX } from 'virtual:icon-paths'

  import type { IconName } from '@/utils/iconNames'

  type Props = {
    name: IconName
    class?: string
  }

  const { name, class: className }: Props = $props()
</script>

<span data-icon class={className}>
  <svg
    class="block max-w-none"
    xmlns="http://www.w3.org/2000/svg"
    viewBox={ICON_VIEW_BOX}
    width="1em"
    height="1em"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d={ICON_PATHS[name]} />
  </svg>
</span>

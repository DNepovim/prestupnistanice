<script lang="ts">
  import Icon from '@/components/Icon.svelte'
  import { getCategoryLabel } from '@/utils/search/categories'
  import type { SearchCategoryKey } from '@/utils/search/types'

  export let value: string
  export let category: SearchCategoryKey | null
  export let listId: string
  export let activeDescendant: string | undefined
  export let inputElement: HTMLInputElement | undefined = undefined
  export let onkeydown: (event: KeyboardEvent) => void
</script>

<div
  class="border-brand-first-900 relative flex items-center gap-3 border-b-2 border-dotted pr-12 focus-within:border-solid max-md:pr-9"
>
  <input
    bind:this={inputElement}
    bind:value
    {onkeydown}
    type="text"
    role="combobox"
    aria-label={category
      ? `Hledat v kategorii ${getCategoryLabel(category)}`
      : 'Hledat knihy, autory a kategorie'}
    aria-autocomplete="list"
    aria-expanded="true"
    aria-controls={listId}
    aria-activedescendant={activeDescendant}
    autocomplete="off"
    placeholder={category ? 'hledat v kategorii…' : 'najděte si svou knihu…'}
    class="font-alt text-brand-first-500 min-w-0 flex-1 bg-transparent pt-3 pb-1 text-3xl leading-[1.2] outline-none max-md:text-xl"
  />
  <span
    role="presentation"
    class="absolute right-2"
    onmousedown={(event) => {
      event.preventDefault()
    }}
  >
    <Icon name="magnifying-glass" class="text-brand-first-500 text-3xl max-md:text-xl" />
  </span>
</div>

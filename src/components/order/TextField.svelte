<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements'

  import { tp } from '@/utils/tp'

  import { FIELD_ERROR, FIELD_INPUT, FIELD_LABEL } from './styles'

  type Props = {
    name: string
    label: string
    value: string
    error?: string
    optional?: boolean
    type?: HTMLInputAttributes['type']
    autocomplete?: HTMLInputAttributes['autocomplete']
    inputmode?: HTMLInputAttributes['inputmode']
    class?: string
    oninput: (value: string) => void
    onblur: () => void
  }

  const {
    name,
    label,
    value,
    error,
    optional = false,
    type = 'text',
    autocomplete,
    inputmode,
    class: className,
    oninput,
    onblur,
  }: Props = $props()

  let lastError = $state('')

  $effect(() => {
    if (error !== undefined) {
      lastError = error
    }
  })
</script>

<div class={['flex flex-col gap-1.5', className]}>
  <label class={FIELD_LABEL} for={`f-${name}`}>
    {tp(label)}
    {#if optional}
      <span class="text-black normal-case">({tp('nepovinné')})</span>
    {/if}
  </label>
  <input
    id={`f-${name}`}
    {name}
    {type}
    {value}
    {autocomplete}
    {inputmode}
    class={FIELD_INPUT}
    aria-invalid={error === undefined ? undefined : 'true'}
    aria-describedby={error === undefined ? undefined : `e-${name}`}
    oninput={(event) => {
      oninput(event.currentTarget.value)
    }}
    {onblur}
  />
  <div class="relative min-h-[1.3rem] overflow-hidden">
    <p
      id={`e-${name}`}
      class={[
        FIELD_ERROR,
        'transition-[translate,opacity] duration-small ease-hover motion-reduce:transition-none',
        error === undefined ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100',
      ]}
      aria-hidden={error === undefined ? 'true' : undefined}
    >
      {tp(error ?? lastError)}
    </p>
  </div>
</div>

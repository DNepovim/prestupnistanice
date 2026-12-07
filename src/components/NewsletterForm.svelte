<script lang="ts">
  import Icon from '@/components/Icon.svelte'
  import { routes } from '@/routes'
  import { emailSchema } from '@/utils/newsletter/emailSchema'

  type Props = {
    inputLabel: string
    lead: string
    placeholder: string
    submit: string
    sending: string
    note: string
    privacyLink: string
    privacyHref: string
    messages: {
      success: string
      invalidEmail: string
      error: string
      unavailable: string
    }
  }

  type Status = 'idle' | 'sending' | 'success' | 'invalid' | 'error' | 'unavailable'

  const {
    inputLabel,
    lead,
    placeholder,
    submit,
    sending,
    note,
    privacyLink,
    privacyHref,
    messages,
  }: Props = $props()

  const UNAVAILABLE_STATUS = 503
  const INVALID_STATUS = 422

  const STATUS_FOR_HTTP = new Map<number, Status>([
    [UNAVAILABLE_STATUS, 'unavailable'],
    [INVALID_STATUS, 'invalid'],
  ])

  let email = $state('')
  let website = $state('')
  let status = $state<Status>('idle')

  const STATUS_MESSAGES = $derived({
    idle: '',
    sending,
    success: messages.success,
    invalid: messages.invalidEmail,
    error: messages.error,
    unavailable: messages.unavailable,
  } satisfies Record<Status, string>)

  const isFailure = $derived(
    status === 'invalid' || status === 'error' || status === 'unavailable',
  )

  const statusFor = (httpStatus: number): Status =>
    STATUS_FOR_HTTP.get(httpStatus) ?? 'error'

  const send = async (): Promise<Status> => {
    const response = await fetch(routes.api.newsletter(), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), website }),
    }).catch(() => undefined)
    if (response === undefined) {
      return 'error'
    }
    return response.ok ? 'success' : statusFor(response.status)
  }

  const onsubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (status === 'sending') {
      return
    }
    if (!emailSchema.safeParse(email).success) {
      status = 'invalid'
      return
    }
    status = 'sending'
    status = await send()
    if (status === 'success') {
      email = ''
    }
  }
</script>

<form class="max-w-[64rem]" novalidate {onsubmit}>
  <label for="newsletter-email" class="sr-only">{inputLabel}</label>
  <p
    class="font-head max-w-[21em] text-[clamp(1.9rem,min(5.6cqw,7svh),3.3rem)] leading-[1.15] font-extrabold tracking-[-0.01em] text-balance"
  >
    {lead}
    <span class="max-xl:whitespace-nowrap"
      ><input
        id="newsletter-email"
        type="email"
        name="email"
        required
        autocomplete="email"
        {placeholder}
        bind:value={email}
        aria-invalid={status === 'invalid' ? 'true' : undefined}
        aria-describedby={isFailure ? 'newsletter-status' : 'newsletter-note'}
        class="border-brand-second-300 w-[min(100%,8.5em)] border-b-2 border-dashed bg-transparent px-[0.1em] font-[inherit] text-white outline-none placeholder:text-white focus:border-solid aria-invalid:border-solid max-xl:min-h-11 max-xl:w-[min(calc(100%-4rem),8.5em)]"
      />
      <button
        type="submit"
        aria-label={submit}
        disabled={status === 'sending'}
        class="text-brand-first-900 ml-[0.2em] inline-grid size-[1.1em] cursor-pointer place-items-center bg-white align-[-0.12em] transition-colors hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-progress disabled:opacity-60 motion-reduce:transition-none max-xl:size-11"
      >
        <Icon name="arrow-right-bold" class="text-[0.6em] leading-none" />
      </button></span
    >
  </p>
  <input
    type="text"
    name="website"
    tabindex="-1"
    autocomplete="off"
    aria-hidden="true"
    class="absolute -left-[9999px] size-px opacity-0"
    bind:value={website}
  />
  <p
    id="newsletter-status"
    role="status"
    aria-live="polite"
    class={[
      'font-alt text-[0.9rem] leading-snug text-white',
      status !== 'idle' && 'mt-4',
      isFailure && 'border-l-2 border-white pl-3 font-semibold',
    ]}
  >
    {STATUS_MESSAGES[status]}
  </p>
  <p
    id="newsletter-note"
    class="mt-5 text-[0.75rem] leading-none tracking-[0.1em] text-white uppercase max-xl:leading-[1.7]"
  >
    {note}
    <a
      href={privacyHref}
      class="underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >{privacyLink}</a
    >
  </p>
</form>

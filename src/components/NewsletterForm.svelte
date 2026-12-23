<script lang="ts">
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
      emptyEmail: string
      invalidEmail: string
      error: string
      unavailable: string
    }
  }

  type Status =
    'idle' | 'sending' | 'success' | 'empty' | 'invalid' | 'error' | 'unavailable'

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
  let fieldElement = $state<HTMLElement>()
  let inputElement = $state<HTMLInputElement>()
  let fit = $state(1)

  const STATUS_MESSAGES = $derived({
    idle: '',
    sending,
    success: messages.success,
    empty: messages.emptyEmail,
    invalid: messages.invalidEmail,
    error: messages.error,
    unavailable: messages.unavailable,
  } satisfies Record<Status, string>)

  const FAILURES: readonly Status[] = ['empty', 'invalid', 'error', 'unavailable']
  const MIN_FIT = 0.6
  const FIT_PADDING_EM = 0.25

  const CHECK_PATH = 'M5 12.5 10 17.5 19 7'

  const PLATES = [
    { tone: 'text-ink-cyan', name: 'cyan' },
    { tone: 'text-ink-magenta', name: 'magenta' },
    { tone: 'text-brand-second-300', name: 'yellow' },
  ] as const

  const RINGS = [
    { tone: 'border-ink-cyan', name: 'cyan' },
    { tone: 'border-ink-magenta', name: 'magenta' },
    { tone: 'border-brand-second-300', name: 'yellow' },
  ] as const

  const STATUS_TONES = {
    idle: 'text-white',
    sending: 'text-white',
    success: 'text-green-300',
    empty: 'text-red-300',
    invalid: 'text-red-300',
    error: 'text-red-300',
    unavailable: 'text-red-300',
  } satisfies Record<Status, string>

  const isFailure = $derived(FAILURES.includes(status))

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

  const measureFit = () => {
    const context = document.createElement('canvas').getContext('2d')
    if (
      fieldElement === undefined ||
      inputElement === undefined ||
      context === null ||
      email === ''
    ) {
      return 1
    }
    const baseSize = parseFloat(window.getComputedStyle(fieldElement).fontSize)
    const { fontWeight, fontFamily } = window.getComputedStyle(inputElement)
    context.font = `${fontWeight} ${String(baseSize)}px ${fontFamily}`
    const available = fieldElement.clientWidth - baseSize * FIT_PADDING_EM
    return Math.min(1, Math.max(MIN_FIT, available / context.measureText(email).width))
  }

  const refit = () => {
    fit = measureFit()
  }

  const stayInvalid = () => (email.trim() === '' ? 'empty' : 'invalid')

  const oninput = () => {
    refit()
    if (status === 'invalid') {
      status = emailSchema.safeParse(email).success ? 'idle' : stayInvalid()
      return
    }
    if (status !== 'sending' && status !== 'idle') {
      status = 'idle'
    }
  }

  const onsubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (status === 'sending') {
      return
    }
    if (email.trim() === '') {
      status = 'empty'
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
      refit()
    }
  }
</script>

<svelte:window onresize={refit} />

<form class="max-w-[64rem]" novalidate {onsubmit}>
  <label for="newsletter-email" class="sr-only">{inputLabel}</label>
  <p
    class="font-head max-w-[21em] text-[clamp(1.9rem,min(5.6cqw,7svh),3.3rem)] leading-[1.15] font-extrabold tracking-[-0.01em] text-balance"
  >
    {lead}
    <span
      class="relative inline-flex items-center align-baseline max-xl:whitespace-nowrap"
      ><span
        bind:this={fieldElement}
        class="relative block h-[1.25em] w-[8.5em] max-xl:min-h-11 max-xl:max-w-[calc(100vw-5rem)]"
        ><input
          bind:this={inputElement}
          id="newsletter-email"
          type="email"
          name="email"
          required
          autocomplete="email"
          {placeholder}
          bind:value={email}
          {oninput}
          style:font-size="{fit}em"
          aria-invalid={isFailure ? 'true' : undefined}
          aria-describedby={isFailure ? 'newsletter-status' : 'newsletter-note'}
          class="border-brand-second-300 size-full border-b-2 border-dashed bg-transparent px-[0.1em] font-[inherit] text-brand-second-50 outline-none placeholder:text-white/60 focus:border-solid aria-invalid:text-red-300"
        /><span
          aria-hidden="true"
          class={[
            'newsletter-underline pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-red-300',
            isFailure && 'newsletter-underline-active',
          ]}
        ></span></span
      >
      <button
        type="submit"
        aria-label={submit}
        aria-disabled={status === 'sending' ? 'true' : undefined}
        aria-busy={status === 'sending' ? 'true' : undefined}
        data-success={status === 'success' ? '' : undefined}
        class="newsletter-submit text-brand-first-900 relative z-10 ml-[0.25em] grid size-[1.2em] shrink-0 cursor-pointer place-items-center rounded-full bg-white outline-none data-success:bg-green-300 aria-busy:cursor-progress motion-reduce:transition-none max-xl:size-11"
      >
        <svg
          viewBox="0 0 100 100"
          class="newsletter-trace pointer-events-none absolute top-1/2 left-1/2 size-[calc(100%+8px)] -translate-1/2 rotate-180 overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="48"
            pathLength="1"
            class="stroke-brand-second-300"
            stroke-width="2"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        {#if status === 'success'}
          <svg
            viewBox="0 0 24 24"
            class="newsletter-check size-[0.62em] max-xl:size-6"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d={CHECK_PATH} />
          </svg>
          <svg
            viewBox="0 0 24 24"
            class="newsletter-plates absolute size-[0.74em] max-xl:size-7"
            fill="none"
            stroke="currentColor"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            {#each PLATES as plate (plate.name)}
              <path
                pathLength="1"
                d={CHECK_PATH}
                class={['newsletter-plate', `newsletter-plate-${plate.name}`, plate.tone]}
              />
            {/each}
          </svg>
          <span
            class="newsletter-rings pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            {#each RINGS as ring (ring.name)}
              <span
                class={[
                  'newsletter-ring absolute inset-0 rounded-full border-2',
                  `newsletter-ring-${ring.name}`,
                  ring.tone,
                ]}
              ></span>
            {/each}
          </span>
        {:else}
          <span
            class="newsletter-arrow pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <span
              class="newsletter-tail absolute top-1/2 right-[32%] h-[2.5px] -translate-y-1/2 bg-current"
            ></span>
            <span
              class="absolute top-1/2 left-1/2 size-[26%] -translate-1/2 rotate-45 border-t-[2.5px] border-r-[2.5px] border-current"
            ></span>
          </span>
        {/if}
      </button>
      <span
        id="newsletter-status"
        role="status"
        aria-live="polite"
        class={[
          'font-alt absolute top-full left-0 mt-1 w-[min(22rem,calc(100vw-2rem))] text-[0.9rem] leading-snug font-normal whitespace-normal',
          STATUS_TONES[status],
        ]}
        >{#key status}<span
            class={[
              'block',
              status !== 'idle' && 'newsletter-message',
              status === 'success' && 'newsletter-message-success',
            ]}>{STATUS_MESSAGES[status]}</span
          >{/key}</span
      >
    </span>
  </p>
  <div
    class="min-h-[calc(3lh+0.25rem)] text-[0.9rem] leading-snug sm:min-h-[calc(2lh+0.25rem)]"
    aria-hidden="true"
  ></div>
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
    id="newsletter-note"
    class="text-[0.75rem] leading-none tracking-[0.1em] text-white uppercase max-xl:leading-[1.7]"
  >
    {note}
    <a
      href={privacyHref}
      class="group/arrow max-xl:tap-area relative mt-[0.6em] block w-fit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >{privacyLink}<span
        aria-hidden="true"
        class="absolute -right-7 bottom-1/2 block size-2 translate-y-1/2 rotate-45 border-t border-r border-current"
      ></span><span
        aria-hidden="true"
        class="absolute -right-[29px] bottom-1/2 block h-px w-4 translate-y-1/2 bg-current transition-all duration-panel group-hover/arrow:w-[calc(100%+2rem)]"
      ></span></a
    >
  </p>
</form>

<style>
  .newsletter-plates {
    display: none;
  }

  .newsletter-underline {
    transform: scaleX(0);
    transform-origin: right;
  }

  .newsletter-underline-active {
    transform: scaleX(1);
    transform-origin: left;
  }

  .newsletter-trace circle {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
  }

  .newsletter-tail {
    width: 36%;
  }

  .newsletter-submit:focus-visible .newsletter-arrow {
    color: var(--color-brand-second-300);
  }

  .newsletter-submit:focus-visible .newsletter-tail {
    width: calc(68% + 3px);
  }

  .newsletter-submit:focus-visible .newsletter-trace circle {
    stroke-dashoffset: 0;
  }

  @media (hover: hover) {
    .newsletter-submit:not([aria-disabled='true']):hover .newsletter-arrow {
      color: var(--color-brand-second-300);
    }
    .newsletter-submit:not([aria-disabled='true']):hover .newsletter-tail {
      width: calc(68% + 3px);
    }
    .newsletter-submit:not([aria-disabled='true']):hover .newsletter-trace circle {
      stroke-dashoffset: 0;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .newsletter-check {
      display: none;
    }
    .newsletter-plates {
      display: block;
      isolation: isolate;
      overflow: visible;
    }
    .newsletter-plate {
      stroke-dasharray: 1;
      mix-blend-mode: multiply;
      opacity: 0.95;
      animation: newsletter-register 1250ms var(--ease-hover) var(--delay, 0ms) backwards;
    }
    .newsletter-plate-cyan {
      --offset-x: -7px;
      --offset-y: -4px;
    }
    .newsletter-plate-magenta {
      --offset-x: 6px;
      --offset-y: -6px;
      --delay: 90ms;
    }
    .newsletter-plate-yellow {
      --offset-x: 1px;
      --offset-y: 8px;
      --delay: 180ms;
    }
    .newsletter-ring {
      mix-blend-mode: screen;
      animation: newsletter-ring 1300ms var(--ease-hover) forwards;
    }
    .newsletter-ring-cyan {
      --shift-x: -0.38em;
      --shift-y: -0.1em;
    }
    .newsletter-ring-magenta {
      --shift-x: 0.34em;
      --shift-y: -0.28em;
      animation-delay: 80ms;
    }
    .newsletter-ring-yellow {
      --shift-x: 0.04em;
      --shift-y: 0.4em;
      animation-delay: 160ms;
    }
    .newsletter-message {
      animation: newsletter-fade-from-top var(--duration-small) var(--ease-out) backwards;
    }
    .newsletter-message-success {
      animation:
        newsletter-fade-from-top var(--duration-small) var(--ease-out) backwards,
        newsletter-focus 1500ms 700ms var(--ease-hover) backwards;
    }
    .newsletter-underline {
      transition: transform var(--duration-small) var(--ease-hover);
    }
    .newsletter-arrow {
      transition: color var(--duration-small) var(--ease-hover) 450ms;
    }
    .newsletter-tail {
      transition: width var(--duration-small) var(--ease-in) 450ms;
    }
    .newsletter-trace circle {
      transition:
        stroke-dashoffset var(--duration-panel) var(--ease-in-out),
        stroke-dasharray var(--duration-panel) var(--ease-in-out);
    }
    .newsletter-submit:focus-visible .newsletter-arrow {
      transition-delay: 0ms;
    }
    .newsletter-submit:focus-visible .newsletter-tail {
      transition: width var(--duration-small) var(--ease-hover);
    }
    .newsletter-submit:focus-visible .newsletter-trace circle {
      transition-delay: var(--duration-small);
    }
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .newsletter-submit:not([aria-disabled='true']):hover .newsletter-arrow {
      transition-delay: 0ms;
    }
    .newsletter-submit:not([aria-disabled='true']):hover .newsletter-tail {
      transition: width var(--duration-small) var(--ease-hover);
    }
    .newsletter-submit:not([aria-disabled='true']):hover .newsletter-trace circle {
      transition-delay: var(--duration-small);
    }
  }

  .newsletter-submit[aria-busy='true'] .newsletter-trace circle {
    stroke-dasharray: 0.03125;
    stroke-dashoffset: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .newsletter-submit[aria-busy='true'] .newsletter-trace circle {
      animation: newsletter-orbit 0.9s linear var(--duration-panel) infinite;
    }
  }

  @media (forced-colors: active) {
    .newsletter-submit[aria-busy='true'] .newsletter-trace circle {
      stroke: ButtonText;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .newsletter-rings {
      display: none;
    }
  }

  @keyframes newsletter-orbit {
    to {
      stroke-dashoffset: -0.0625;
    }
  }

  @keyframes newsletter-register {
    0% {
      translate: var(--offset-x) var(--offset-y);
      stroke-dashoffset: 1;
    }
    50% {
      stroke-dashoffset: 0;
      translate: calc(var(--offset-x) * 0.55) calc(var(--offset-y) * 0.55);
    }
    78% {
      translate: calc(var(--offset-x) * -0.16) calc(var(--offset-y) * -0.16);
    }
    100% {
      translate: 0 0;
      stroke-dashoffset: 0;
    }
  }

  @keyframes newsletter-ring {
    0% {
      translate: var(--shift-x) var(--shift-y);
      scale: 1.05;
      opacity: 0;
    }
    18% {
      opacity: 1;
    }
    60% {
      translate: 0 0;
      scale: 1.55;
      opacity: 0.95;
    }
    100% {
      translate: 0 0;
      scale: 2.2;
      opacity: 0;
    }
  }

  @keyframes newsletter-focus {
    0% {
      text-shadow:
        -5px 0 0 var(--color-ink-cyan),
        5px 1px 0 var(--color-ink-magenta),
        0 -4px 0 var(--color-brand-second-300);
    }
    70% {
      text-shadow:
        -1.5px 0 0 var(--color-ink-cyan),
        1.5px 0 0 var(--color-ink-magenta),
        0 -1px 0 var(--color-brand-second-300);
    }
    100% {
      text-shadow: 0 0 0 transparent;
    }
  }

  @keyframes newsletter-fade-from-top {
    from {
      opacity: 0;
      translate: 0 -0.5rem;
    }
    to {
      opacity: 1;
      translate: 0;
    }
  }
</style>

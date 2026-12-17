import { ENV_NAME, RESEND_API_KEY } from 'astro:env/server'

import { SHOP_EMAIL } from '@/consts'

const RESEND_SEND_URL = 'https://api.resend.com/emails'
const RESEND_TIMEOUT_MS = 6000
const RETRY_DELAYS_MS = [500, 1500] as const
const TOO_MANY_REQUESTS_STATUS = 429
const SERVER_ERROR_STATUS = 500
const SENDER = `Přestupní stanice <${SHOP_EMAIL}>`

type TransactionalEmail = {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string
  idempotencyKey?: string
}

export type TransactionalResult = { ok: true } | { ok: false; code: string }

type Attempt = { ok: true } | { ok: false; code: string; status: number | undefined }

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })

const isRetryable = (status: number | undefined) =>
  status === undefined ||
  status === TOO_MANY_REQUESTS_STATUS ||
  status >= SERVER_ERROR_STATUS

const post = async (apiKey: string, email: TransactionalEmail): Promise<Attempt> => {
  const response = await fetch(RESEND_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(email.idempotencyKey === undefined
        ? {}
        : { 'Idempotency-Key': email.idempotencyKey }),
    },
    body: JSON.stringify({
      from: SENDER,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      text: email.text,
      reply_to: email.replyTo ?? SHOP_EMAIL,
    }),
    signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
  }).catch((error: unknown) => (error instanceof Error ? error.name : 'network error'))

  return typeof response === 'string'
    ? { ok: false, code: response, status: undefined }
    : response.ok
      ? { ok: true }
      : { ok: false, code: `http ${String(response.status)}`, status: response.status }
}

const postWithRetry = async (
  apiKey: string,
  email: TransactionalEmail,
  delays: readonly number[],
): Promise<Attempt> => {
  const attempt = await post(apiKey, email)
  const [delay, ...rest] = delays
  if (attempt.ok || delay === undefined || !isRetryable(attempt.status)) {
    return attempt
  }
  await sleep(delay)
  return postWithRetry(apiKey, email, rest)
}

export const sendTransactionalEmail = async (
  email: TransactionalEmail,
): Promise<TransactionalResult> => {
  if (RESEND_API_KEY === undefined || RESEND_API_KEY === '') {
    if (ENV_NAME === 'production') {
      return { ok: false, code: 'not-configured' }
    }
    console.info(`Email "${email.subject}" (Resend is not configured)`)
    return { ok: true }
  }
  const result = await postWithRetry(RESEND_API_KEY, email, RETRY_DELAYS_MS)
  return result.ok ? { ok: true } : { ok: false, code: result.code }
}

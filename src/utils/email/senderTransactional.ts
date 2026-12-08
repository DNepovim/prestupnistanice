import { ENV_NAME, SENDER_API_TOKEN } from 'astro:env/server'

const SENDER_SEND_URL = 'https://api.sender.net/v2/message/send'
const SENDER_TIMEOUT_MS = 6000
const RETRY_DELAYS_MS = [500, 1500] as const
const TOO_MANY_REQUESTS_STATUS = 429
const SERVER_ERROR_STATUS = 500
const CLIENT_ERROR_STATUS = 400
const SENDER = { email: 'objednavky@knihyps.cz', name: 'Přestupní stanice' } as const

type Recipient = {
  email: string
  name?: string
}

type TransactionalEmail = {
  to: Recipient
  subject: string
  html: string
  text: string
  replyTo?: string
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

const isRejected = (status: number | undefined) =>
  status !== undefined &&
  status >= CLIENT_ERROR_STATUS &&
  status < SERVER_ERROR_STATUS &&
  status !== TOO_MANY_REQUESTS_STATUS

const post = async (token: string, email: TransactionalEmail): Promise<Attempt> => {
  const response = await fetch(SENDER_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      from: SENDER,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      ...(email.replyTo === undefined ? {} : { headers: { 'Reply-To': email.replyTo } }),
    }),
    signal: AbortSignal.timeout(SENDER_TIMEOUT_MS),
  }).catch((error: unknown) => (error instanceof Error ? error.name : 'network error'))

  return typeof response === 'string'
    ? { ok: false, code: response, status: undefined }
    : response.ok
      ? { ok: true }
      : { ok: false, code: `http ${String(response.status)}`, status: response.status }
}

const postWithRetry = async (
  token: string,
  email: TransactionalEmail,
  delays: readonly number[],
): Promise<Attempt> => {
  const attempt = await post(token, email)
  const [delay, ...rest] = delays
  if (attempt.ok || delay === undefined || !isRetryable(attempt.status)) {
    return attempt
  }
  await sleep(delay)
  return postWithRetry(token, email, rest)
}

const sendWithoutReplyTo = async (
  token: string,
  email: TransactionalEmail,
  attempt: Attempt,
): Promise<Attempt> =>
  !attempt.ok && email.replyTo !== undefined && isRejected(attempt.status)
    ? postWithRetry(token, { ...email, replyTo: undefined }, RETRY_DELAYS_MS)
    : attempt

export const sendTransactionalEmail = async (
  email: TransactionalEmail,
): Promise<TransactionalResult> => {
  if (SENDER_API_TOKEN === undefined || SENDER_API_TOKEN === '') {
    if (ENV_NAME === 'production') {
      return { ok: false, code: 'not-configured' }
    }
    console.info(`Email "${email.subject}" (Sender is not configured)`)
    return { ok: true }
  }
  const first = await postWithRetry(SENDER_API_TOKEN, email, RETRY_DELAYS_MS)
  const result = await sendWithoutReplyTo(SENDER_API_TOKEN, email, first)
  return result.ok ? { ok: true } : { ok: false, code: result.code }
}

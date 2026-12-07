import { z } from 'astro/zod'

const SENDER_SUBSCRIBERS_URL = 'https://api.sender.net/v2/subscribers'
const SENDER_TIMEOUT_MS = 6000
const UNAVAILABLE_STATUSES = [401, 403, 429]
const SERVER_ERROR_STATUS = 500

type ConsentSource = 'formular' | 'objednavka'

type SenderSubscriber = {
  email: string
  groupId: string
  source: ConsentSource
  consentAt: Date
}

export type SenderResult =
  | { status: 'subscribed' }
  | { status: 'rejected'; httpStatus: number }
  | { status: 'unavailable'; reason: string }

const responseSchema = z.object({ success: z.boolean() })

const unavailable = (reason: string): SenderResult => ({ status: 'unavailable', reason })

const readJson = (response: Response) => response.json().catch(() => undefined)

const classify = async (response: Response): Promise<SenderResult> => {
  if (
    UNAVAILABLE_STATUSES.includes(response.status) ||
    response.status >= SERVER_ERROR_STATUS
  ) {
    return unavailable(`http ${String(response.status)}`)
  }
  if (!response.ok) {
    return { status: 'rejected', httpStatus: response.status }
  }
  const parsed = responseSchema.safeParse(await readJson(response))
  if (!parsed.success) {
    return unavailable('unexpected response')
  }
  return parsed.data.success
    ? { status: 'subscribed' }
    : { status: 'rejected', httpStatus: response.status }
}

export const addSenderSubscriber = async (
  token: string,
  subscriber: SenderSubscriber,
): Promise<SenderResult> => {
  const response = await fetch(SENDER_SUBSCRIBERS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      email: subscriber.email,
      groups: [subscriber.groupId],
      fields: {
        consent_source: subscriber.source,
        consent_at: subscriber.consentAt.toISOString(),
      },
      trigger_automation: true,
    }),
    signal: AbortSignal.timeout(SENDER_TIMEOUT_MS),
  }).catch((error: unknown) =>
    unavailable(error instanceof Error ? error.name : 'network error'),
  )

  return response instanceof Response ? classify(response) : response
}

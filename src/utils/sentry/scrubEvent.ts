import type { init } from '@sentry/astro'

import { routes } from '@/routes'

type SentryOptions = NonNullable<Parameters<typeof init>[0]>
type SentryEvent = Parameters<NonNullable<SentryOptions['beforeSend']>>[0]
type SentryBreadcrumb = Parameters<NonNullable<SentryOptions['beforeBreadcrumb']>>[0]
type Dictionary = Record<string, unknown>

const WHITESPACE_PATTERN = /(\s+)/
const QUERY_PATTERN = /\?\S+/g
const URL_SUFFIX_PATTERN = /[?#]/
const ORDER_PATH = routes.orderStatus('')
const TOKEN_PATTERN = new RegExp(
  `(${ORDER_PATH.replaceAll('/', '\\/')})[\\w-]{24,512}`,
  'g',
)

const SAFE_REQUEST_HEADERS = new Set(['accept', 'content-type', 'user-agent'])

const isDictionary = (value: unknown): value is Dictionary =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const maskEmail = (part: string) =>
  part.includes('@') && part.includes('.') ? '[email]' : part

const scrubText = (text: string) =>
  text
    .split(WHITESPACE_PATTERN)
    .map(maskEmail)
    .join('')
    .replaceAll(TOKEN_PATTERN, `$1[token]`)
    .replaceAll(QUERY_PATTERN, '')

const scrubUrl = (url: string) => scrubText(url.split(URL_SUFFIX_PATTERN, 1)[0] ?? '')

const scrubValue = (value: unknown): unknown => {
  if (typeof value === 'string') return scrubText(value)
  if (Array.isArray(value)) return value.map(scrubValue)
  if (isDictionary(value)) return scrubDictionary(value)
  return value
}

const scrubDictionary = (dictionary: Dictionary): Dictionary =>
  Object.fromEntries(
    Object.entries(dictionary).map(([key, value]) => [key, scrubValue(value)]),
  )

const scrubOptionalUrl = (url: string | undefined) =>
  url === undefined ? undefined : scrubUrl(url)

const scrubOptionalText = (text: string | undefined) =>
  text === undefined ? undefined : scrubText(text)

const scrubFrame = <Frame extends { filename?: string; abs_path?: string }>(
  frame: Frame,
): Frame => ({
  ...frame,
  filename: scrubOptionalUrl(frame.filename),
  abs_path: scrubOptionalUrl(frame.abs_path),
  vars: undefined,
})

const scrubException = (
  exception: NonNullable<SentryEvent['exception']>['values'] extends
    (infer Item)[] | undefined
    ? Item
    : never,
) => ({
  ...exception,
  value: scrubOptionalText(exception.value),
  stacktrace: exception.stacktrace && {
    ...exception.stacktrace,
    frames: exception.stacktrace.frames?.map(scrubFrame),
  },
})

const scrubHeaders = (headers: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(headers)
      .filter(([name]) => SAFE_REQUEST_HEADERS.has(name.toLowerCase()))
      .map(([name, value]) => [name, scrubText(value)]),
  )

const scrubRequest = (request: NonNullable<SentryEvent['request']>) => ({
  method: request.method,
  url: scrubOptionalUrl(request.url),
  headers: request.headers && scrubHeaders(request.headers),
})

export const scrubBreadcrumb = (
  breadcrumb: SentryBreadcrumb,
): SentryBreadcrumb | null => {
  if (breadcrumb.category === 'console') return null
  const { data } = breadcrumb
  return {
    ...breadcrumb,
    message: scrubOptionalText(breadcrumb.message),
    data: data && {
      ...scrubDictionary(data),
      ...Object.fromEntries(
        ['url', 'from', 'to']
          .map((key) => [key, data[key]] as const)
          .filter(
            (entry): entry is readonly [string, string] => typeof entry[1] === 'string',
          )
          .map(([key, value]) => [key, scrubUrl(value)]),
      ),
    },
  }
}

export const scrubSentryEvent = (event: SentryEvent): SentryEvent => ({
  ...event,
  message: scrubOptionalText(event.message),
  logentry: event.logentry && {
    ...event.logentry,
    message: scrubOptionalText(event.logentry.message),
    params: undefined,
  },
  transaction: scrubOptionalUrl(event.transaction),
  server_name: undefined,
  user: undefined,
  request: event.request && scrubRequest(event.request),
  tags:
    event.tags &&
    Object.fromEntries(
      Object.entries(event.tags).map(([key, value]) => [
        key,
        typeof value === 'string' ? scrubText(value) : value,
      ]),
    ),
  extra: event.extra && scrubDictionary(event.extra),
  exception: event.exception && {
    ...event.exception,
    values: event.exception.values?.map(scrubException),
  },
  breadcrumbs: event.breadcrumbs
    ?.map(scrubBreadcrumb)
    .filter((breadcrumb) => breadcrumb !== null),
})

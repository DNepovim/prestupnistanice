import type { init } from '@sentry/astro'

import { routes } from '@/routes'

type SentryOptions = NonNullable<Parameters<typeof init>[0]>
type SentryEvent = Parameters<NonNullable<SentryOptions['beforeSend']>>[0]
type SentryBreadcrumb = Parameters<NonNullable<SentryOptions['beforeBreadcrumb']>>[0]
type Dictionary = Record<string, unknown>

const EMAIL_PATTERN =
  /[^\s@()<>,;:'"/]{1,64}@[^\s@()<>,;:'"/]{1,255}\.[^\s@()<>,;:'"/]{1,63}/g
const QUERY_PATTERN = /\?\S+/g
const URL_SUFFIX_PATTERN = /[?#]/
const ORDER_PATH = routes.orderStatus('')
const TOKEN_PATTERN = new RegExp(
  `(${ORDER_PATH.replaceAll('/', '\\/')})[\\w-]{24,512}`,
  'g',
)

const MAX_DEPTH = 6
const SAFE_REQUEST_HEADERS = new Set(['accept', 'content-type', 'user-agent'])
const SAFE_CONTEXTS = new Set(['runtime', 'os', 'trace'])

const isDictionary = (value: unknown): value is Dictionary =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const maskToken = (text: string) => text.replaceAll(TOKEN_PATTERN, '$1[token]')

const stripUrlSuffix = (url: string) => url.split(URL_SUFFIX_PATTERN, 1)[0] ?? ''

const scrubText = (text: string) =>
  maskToken(text.replaceAll(QUERY_PATTERN, '').replaceAll(EMAIL_PATTERN, '[email]'))

const scrubUrl = (url: string) => scrubText(stripUrlSuffix(url))

const scrubPath = (path: string) => maskToken(stripUrlSuffix(path))

const scrubValue = (value: unknown, depth: number): unknown => {
  if (typeof value === 'string') return scrubText(value)
  if (depth >= MAX_DEPTH && typeof value === 'object' && value !== null) {
    return '[truncated]'
  }
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, depth + 1))
  if (isDictionary(value)) return scrubDictionary(value, depth + 1)
  return value
}

const scrubDictionary = (dictionary: Dictionary, depth = 0): Dictionary =>
  Object.fromEntries(
    Object.entries(dictionary).map(([key, value]) => [key, scrubValue(value, depth)]),
  )

const scrubOptionalText = (text: string | undefined) =>
  text === undefined ? undefined : scrubText(text)

const scrubFrame = <Frame extends { filename?: string; abs_path?: string }>(
  frame: Frame,
): Frame => ({
  ...frame,
  filename: frame.filename === undefined ? undefined : scrubPath(frame.filename),
  abs_path: frame.abs_path === undefined ? undefined : scrubPath(frame.abs_path),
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
  mechanism: exception.mechanism && {
    ...exception.mechanism,
    data:
      exception.mechanism.data &&
      Object.fromEntries(
        Object.entries(exception.mechanism.data).map(([key, value]) => [
          key,
          typeof value === 'string' ? scrubText(value) : value,
        ]),
      ),
  },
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
  url: request.url === undefined ? undefined : scrubUrl(request.url),
  headers: request.headers && scrubHeaders(request.headers),
})

const scrubContexts = (contexts: NonNullable<SentryEvent['contexts']>) =>
  Object.fromEntries(
    Object.entries(contexts)
      .filter(([name]) => SAFE_CONTEXTS.has(name))
      .map(([name, context]) => [name, context && scrubDictionary(context)]),
  )

const URL_DATA_KEYS = new Set(['url', 'from', 'to'])

const scrubBreadcrumbData = (data: Dictionary) =>
  Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      key,
      URL_DATA_KEYS.has(key) && typeof value === 'string'
        ? scrubUrl(value)
        : scrubValue(value, 1),
    ]),
  )

export const scrubBreadcrumb = (breadcrumb: SentryBreadcrumb): SentryBreadcrumb | null =>
  breadcrumb.category === 'console'
    ? null
    : {
        ...breadcrumb,
        message: scrubOptionalText(breadcrumb.message),
        data: breadcrumb.data && scrubBreadcrumbData(breadcrumb.data),
      }

export const scrubSentryEvent = (event: SentryEvent): SentryEvent => ({
  type: event.type,
  event_id: event.event_id,
  timestamp: event.timestamp,
  platform: event.platform,
  level: event.level,
  environment: event.environment,
  release: event.release,
  sdk: event.sdk,
  modules: event.modules,
  fingerprint: event.fingerprint,
  message: scrubOptionalText(event.message),
  logentry: event.logentry && {
    message: scrubOptionalText(event.logentry.message),
  },
  transaction: event.transaction === undefined ? undefined : scrubUrl(event.transaction),
  request: event.request && scrubRequest(event.request),
  contexts: event.contexts && scrubContexts(event.contexts),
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
    values: event.exception.values?.map(scrubException),
  },
  breadcrumbs: event.breadcrumbs
    ?.map(scrubBreadcrumb)
    .filter((breadcrumb) => breadcrumb !== null),
})

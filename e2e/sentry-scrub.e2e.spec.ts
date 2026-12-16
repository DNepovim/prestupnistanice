import { expect, test } from '@playwright/test'

import { createSentryOptions } from '@/utils/sentry/createSentryOptions'
import { scrubBreadcrumb, scrubSentryEvent } from '@/utils/sentry/scrubEvent'

type Event = Parameters<typeof scrubSentryEvent>[0]

const TOKEN = 'Zm9vYmFyYmF6cXV4MTIzNDU2Nzg5MA'
const PERSONAL = [TOKEN, 'jana@example.test', '203.0.113.7', 'session=abc', 'secret']

const createEvent = (): Event => ({
  type: undefined,
  message: `Chyba pro jana@example.test na /objednavka/${TOKEN}?foo=bar`,
  transaction: `GET /objednavka/${TOKEN}`,
  server_name: 'host',
  user: { ip_address: '203.0.113.7', email: 'jana@example.test' },
  request: {
    method: 'GET',
    url: `https://example.test/objednavka/${TOKEN}?email=jana@example.test`,
    query_string: 'email=jana@example.test',
    cookies: { session: 'abc' },
    headers: {
      cookie: 'session=abc',
      authorization: 'Bearer secret',
      'x-forwarded-for': '203.0.113.7',
      forwarded: 'for=203.0.113.7',
      referer: `https://example.test/objednavka/${TOKEN}`,
      'user-agent': 'Mozilla/5.0',
      'content-type': 'application/json',
    },
  },
  tags: { url: `/objednavka/${TOKEN}`, mail: 'jana@example.test', count: 3 },
  extra: { nested: { to: ['jana@example.test'] }, plain: 'bez údajů' },
  exception: {
    values: [
      {
        type: 'Error',
        value: 'Odeslání na jana@example.test selhalo',
        stacktrace: {
          frames: [
            {
              filename: `/var/task/objednavka/${TOKEN}/handler.mjs?x=1`,
              abs_path: `file:///var/task/objednavka/${TOKEN}/handler.mjs`,
              function: 'handler',
              vars: { email: 'jana@example.test' },
            },
          ],
        },
      },
    ],
  },
  breadcrumbs: [
    { category: 'console', message: 'jana@example.test' },
    { category: 'http', data: { url: `/objednavka/${TOKEN}?a=1`, status: 200 } },
  ],
})

test('událost s tokenem, e-mailem, IP a hlavičkami odchází zmaskovaná', () => {
  const scrubbed = scrubSentryEvent(createEvent())
  const serialized = JSON.stringify(scrubbed)

  for (const personal of PERSONAL) {
    expect(serialized).not.toContain(personal)
  }
  expect(scrubbed.transaction).toBe('GET /objednavka/[token]')
  expect(scrubbed.request?.url).toBe('https://example.test/objednavka/[token]')
  expect(scrubbed.request?.query_string).toBeUndefined()
  expect(scrubbed.request?.cookies).toBeUndefined()
  expect(scrubbed.request?.headers).toEqual({
    'user-agent': 'Mozilla/5.0',
    'content-type': 'application/json',
  })
  expect(scrubbed.user).toBeUndefined()
  expect(scrubbed.message).toBe('Chyba pro [email] na /objednavka/[token]')
  expect(scrubbed.exception?.values?.[0]?.value).toBe('Odeslání na [email] selhalo')
  expect(scrubbed.tags).toEqual({ url: '/objednavka/[token]', mail: '[email]', count: 3 })
  expect(scrubbed.extra).toEqual({ nested: { to: ['[email]'] }, plain: 'bez údajů' })
})

test('stack frames přijdou o proměnné a token v cestě', () => {
  const frame =
    scrubSentryEvent(createEvent()).exception?.values?.[0]?.stacktrace?.frames?.[0]

  expect(frame?.filename).toBe('/var/task/objednavka/[token]/handler.mjs')
  expect(frame?.abs_path).toBe('file:///var/task/objednavka/[token]/handler.mjs')
  expect(frame?.function).toBe('handler')
  expect(frame?.vars).toBeUndefined()
})

test('breadcrumby z konzole se zahodí a adresy ostatních se maskují', () => {
  const breadcrumbs = scrubSentryEvent(createEvent()).breadcrumbs

  expect(breadcrumbs).toHaveLength(1)
  expect(breadcrumbs?.[0]?.data).toEqual({ url: '/objednavka/[token]', status: 200 })
  expect(scrubBreadcrumb({ category: 'console', message: 'x' })).toBeNull()
  expect(
    scrubBreadcrumb({
      category: 'navigation',
      data: { from: `/objednavka/${TOKEN}`, to: '/kosik?a=b' },
    })?.data,
  ).toEqual({ from: '/objednavka/[token]', to: '/kosik' })
})

test('událost bez osobních údajů zůstane beze změny', () => {
  const event: Event = {
    type: undefined,
    message: 'Chyba čtení skladu',
    transaction: 'GET /knihy/postdejiny',
    request: { method: 'GET', url: 'https://example.test/knihy/postdejiny' },
    tags: { runtime: 'node' },
    extra: { attempt: 2 },
    exception: {
      values: [
        {
          type: 'Error',
          value: 'Čtení skladu selhalo',
          stacktrace: { frames: [{ filename: '/var/task/entry.mjs', function: 'read' }] },
        },
      ],
    },
  }

  expect(JSON.parse(JSON.stringify(scrubSentryEvent(event)))).toEqual(event)
})

test('konfigurace nezapíná replay, tracing ani osobní údaje', () => {
  const options = createSentryOptions({
    dsn: 'https://key@o1.ingest.de.sentry.io/1',
    envName: 'production',
  })

  expect(options.dsn).toBe('https://key@o1.ingest.de.sentry.io/1')
  expect(options.tracesSampleRate).toBeUndefined()
  expect(options.tracesSampler).toBeUndefined()
  expect(options.integrations).toBeUndefined()
  expect(options.dataCollection).toEqual({
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
  })
  expect(options.beforeSend).toBe(scrubSentryEvent)
  expect(options.beforeBreadcrumb).toBe(scrubBreadcrumb)
})

test('mimo produkci nebo bez DSN se nic neodesílá', () => {
  const dsn = 'https://key@o1.ingest.de.sentry.io/1'

  expect(createSentryOptions({ dsn, envName: 'staging' }).dsn).toBeUndefined()
  expect(
    createSentryOptions({ dsn: undefined, envName: 'production' }).dsn,
  ).toBeUndefined()
})

test('kontexty a mechanismus jsou zmaskované, neznámé pole nepřežije', () => {
  const event = {
    ...createEvent(),
    unknown_field: 'jana@example.test',
    contexts: {
      trace: {
        trace_id: 't',
        span_id: 's',
        data: { target: `/objednavka/${TOKEN}`, mail: 'jana@example.test' },
      },
      runtime: { name: 'node' },
      cloud_resource: { host: 'jana@example.test' },
    },
    exception: {
      values: [
        {
          type: 'Error',
          value: 'x',
          mechanism: {
            type: 'auto',
            handled: false,
            data: { route: `/objednavka/${TOKEN}` },
          },
        },
      ],
    },
  }
  const scrubbed = scrubSentryEvent(event)
  const serialized = JSON.stringify(scrubbed)

  expect(serialized).not.toContain(TOKEN)
  expect(serialized).not.toContain('jana@example.test')
  expect(serialized).not.toContain('unknown_field')
  expect(scrubbed.contexts).toEqual({
    trace: {
      trace_id: 't',
      span_id: 's',
      data: { target: '/objednavka/[token]', mail: '[email]' },
    },
    runtime: { name: 'node' },
  })
  expect(scrubbed.exception?.values?.[0]?.mechanism?.data).toEqual({
    route: '/objednavka/[token]',
  })
})

test('cesty balíčků ve stack trace zůstanou, e-maily v textu se maskují', () => {
  const frames = [
    { filename: 'node_modules/@notionhq/client/build/Client.js', function: 'a' },
    { abs_path: '/var/task/node_modules/@vercel/functions/index.js', function: 'b' },
  ]
  const scrubbed = scrubSentryEvent({
    type: undefined,
    message: 'a@b.cz, (a@b.cz) a ?email=a@b.cz',
    exception: { values: [{ stacktrace: { frames } }] },
  })

  expect(
    JSON.parse(JSON.stringify(scrubbed.exception?.values?.[0]?.stacktrace?.frames)),
  ).toEqual(frames)
  expect(scrubbed.message).toBe('[email], ([email]) a ')
})

test('cyklická data nezpůsobí pád', () => {
  const cycle: Record<string, unknown> = { mail: 'a@b.cz' }
  cycle.self = cycle
  const scrubbed = scrubSentryEvent({ type: undefined, extra: cycle })

  expect(JSON.stringify(scrubbed)).not.toContain('a@b.cz')
})

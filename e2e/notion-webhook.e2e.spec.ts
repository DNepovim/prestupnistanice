import { createHmac } from 'node:crypto'
import { expect, test } from '@playwright/test'

import type { FailureAlert } from '@/utils/alert/failureEmail'
import {
  processStatusWebhook,
  type StatusEmail,
  type StatusOrder,
  type StatusWebhookDeps,
} from '@/utils/order/processStatusWebhook'

const SECRET = 'secret_test_verification_token'
const PAGE_ID = 'page-1'

const sign = (body: string, secret = SECRET) =>
  `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`

const eventBody = JSON.stringify({
  type: 'page.properties_updated',
  entity: { id: PAGE_ID, type: 'page' },
})

const createWorld = (initial: Partial<StatusOrder> = {}) => {
  const state: { order: StatusOrder; sent: StatusEmail[]; marks: string[] } = {
    order: {
      pageId: PAGE_ID,
      orderNumber: '2026-0042',
      email: 'jana@example.test',
      status: 'Odesláno',
      notifiedStatus: '',
      delivery: 'Balíkovna – výdejna',
      handover: '',
      ...initial,
    },
    sent: [],
    marks: [],
  }
  const deps: StatusWebhookDeps = {
    secret: SECRET,
    siteUrl: 'https://example.test',
    managerEmails: {},
    readOrder: () => Promise.resolve(state.order),
    sendEmail: (email) => {
      const headers = new Headers({ 'Idempotency-Key': email.idempotencyKey })
      expect(headers.get('Idempotency-Key')).toBe(email.idempotencyKey)
      const alreadySent = state.sent.some(
        ({ idempotencyKey }) => idempotencyKey === email.idempotencyKey,
      )
      state.sent = alreadySent ? state.sent : [...state.sent, email]
      return Promise.resolve({ ok: true })
    },
    markNotified: (_pageId, status) => {
      state.marks = [...state.marks, status]
      state.order = { ...state.order, notifiedStatus: status }
      return Promise.resolve()
    },
    reportFailure: () => undefined,
  }
  return { state, deps }
}

const deliver = (deps: StatusWebhookDeps, body = eventBody, signature = sign(body)) =>
  processStatusWebhook(deps, { rawBody: body, signature })

test('změna na Odesláno pošle jeden e-mail a opakovaná událost další neposílá', async () => {
  const { state, deps } = createWorld()

  expect(await deliver(deps)).toBe(200)
  expect(state.sent).toHaveLength(1)
  const [email] = state.sent
  expect(email?.to).toBe('jana@example.test')
  expect(email?.idempotencyKey).toBe('order-2026-0042-status-shipped')
  expect(email?.subject).toContain('2026-0042')
  expect(email?.text).toContain('odesláno')
  expect(email?.html).toContain('2026-0042')
  expect(state.marks).toEqual(['Odesláno'])

  expect(await deliver(deps)).toBe(200)
  expect(state.sent).toHaveLength(1)
  expect(state.marks).toEqual(['Odesláno'])
})

test('neplatný nebo chybějící podpis vrací 401 a nic neodešle', async () => {
  const { state, deps } = createWorld()

  expect(await deliver(deps, eventBody, sign(eventBody, 'jiny-token'))).toBe(401)
  expect(await processStatusWebhook(deps, { rawBody: eventBody, signature: null })).toBe(
    401,
  )
  expect(await deliver(deps, eventBody, sign(eventBody).slice(0, -2))).toBe(401)
  expect(state.sent).toHaveLength(0)
  expect(state.marks).toHaveLength(0)
})

test('stav Nová e-mail neposílá', async () => {
  const { state, deps } = createWorld({ status: 'Nová' })

  expect(await deliver(deps)).toBe(200)
  expect(state.sent).toHaveLength(0)
  expect(state.marks).toHaveLength(0)
})

test('selhání Resendu nezapíše oznámený stav a vrátí dočasnou chybu', async () => {
  const { state, deps } = createWorld()

  expect(
    await deliver({
      ...deps,
      sendEmail: () => Promise.resolve({ ok: false, code: 'http 500' }),
    }),
  ).toBe(503)
  expect(state.marks).toHaveLength(0)
})

test('ověřovací žádost vrátí 200 a bez tokenu v prostředí endpoint vrací 503', async () => {
  const { deps } = createWorld()
  const verification = JSON.stringify({ verification_token: 'secret_abc' })

  expect(
    await processStatusWebhook(
      { ...deps, secret: undefined },
      {
        rawBody: verification,
        signature: null,
      },
    ),
  ).toBe(200)
  expect(await deliver({ ...deps, secret: undefined })).toBe(503)
})

test('klíč idempotence je ASCII a e-mail odejde pro všechny tři stavy', async () => {
  const sent = await Promise.all(
    ['Zaplaceno', 'Odesláno', 'Zrušeno'].map(async (status) => {
      const { state, deps } = createWorld({ status })
      expect(await deliver(deps)).toBe(200)
      return state.sent
    }),
  )

  expect(sent.map((emails) => emails.length)).toEqual([1, 1, 1])
  expect(sent.flat().map(({ idempotencyKey }) => idempotencyKey)).toEqual([
    'order-2026-0042-status-paid',
    'order-2026-0042-status-shipped',
    'order-2026-0042-status-cancelled',
  ])
  sent.flat().forEach(({ idempotencyKey }) => {
    expect(idempotencyKey).toMatch(/^[\x20-\x7E]+$/)
  })
})

test('selhání stavového e-mailu, označení i čtení objednávky hlásí reportFailure bez osobních údajů', async () => {
  const { deps } = createWorld()
  const reports: FailureAlert[] = []
  const reporting = {
    ...deps,
    reportFailure: (alert: FailureAlert) => {
      reports.push(alert)
    },
  }

  await deliver({
    ...reporting,
    sendEmail: () => Promise.resolve({ ok: false, code: 'http 500' }),
  })
  await deliver({
    ...reporting,
    markNotified: () => Promise.reject(new TypeError('jana@example.test')),
  })
  await deliver({
    ...reporting,
    readOrder: () => Promise.reject(new RangeError('Praha 110 00')),
  })

  expect(reports).toEqual([
    { area: 'order-status-email', code: 'http 500', orderNumber: '2026-0042' },
    { area: 'order-status-mark', code: 'TypeError', orderNumber: '2026-0042' },
    { area: 'order-status-read', code: 'RangeError' },
  ])
  expect(JSON.stringify(reports)).not.toContain('example.test')
})

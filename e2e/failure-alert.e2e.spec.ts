import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

import { createFailureReporter } from '@/utils/alert/createFailureReporter'
import { buildAlertKey, renderFailureEmail } from '@/utils/alert/failureEmail'
import type { TransactionalResult } from '@/utils/email/resendTransactional'

type Sent = Parameters<Parameters<typeof createFailureReporter>[0]['sendEmail']>[0]

const SITE_URL = 'https://example.test'
const PERSONAL = ['jana@example.test', 'Jana Nováková', 'Dlouhá 12', 'Praha']
const START = new Date('2026-12-16T10:15:00Z')

const createWorld = (
  options: { isEnabled?: boolean; result?: () => Promise<TransactionalResult> } = {},
) => {
  const state: { sent: Sent[]; pending: Promise<void>[]; time: Date } = {
    sent: [],
    pending: [],
    time: START,
  }
  const report = createFailureReporter({
    isEnabled: options.isEnabled ?? true,
    siteUrl: SITE_URL,
    now: () => state.time,
    sendEmail: (email) => {
      state.sent = [...state.sent, email]
      return options.result?.() ?? Promise.resolve({ ok: true })
    },
    schedule: (task) => {
      state.pending = [...state.pending, task]
    },
  })
  const settle = () => Promise.all(state.pending)
  return { state, report, settle }
}

test('e-mail obsahuje oblast, kód, číslo objednávky a čas, ale žádné osobní údaje', () => {
  const email = renderFailureEmail({
    alert: { area: 'order-email-customer', code: 'http 500', orderNumber: '2026-0042' },
    at: START,
    siteUrl: SITE_URL,
  })

  expect(email.to).toBe('jakub.skalak@knihyps.cz')
  expect(email.subject).toBe('Chyba na webu: E-mail zákazníkovi k objednávce')
  for (const part of [email.html, email.text]) {
    expect(part).toContain('http 500')
    expect(part).toContain('2026-0042')
    expect(part).toContain('Vercel')
    expect(part).toContain('Notion')
    for (const personal of PERSONAL) {
      expect(part).not.toContain(personal)
    }
  }
})

test('kód s nebezpečnými znaky je v e-mailu očištěn', () => {
  const email = renderFailureEmail({
    alert: { area: 'stock', code: '<b>jana@example.test</b>' },
    at: START,
    siteUrl: SITE_URL,
  })

  expect(email.html).not.toContain('<b>jana')
  expect(email.text).not.toContain('<')
})

test('klíč deduplikace je ASCII a stabilní v rámci hodiny', () => {
  const alert = { area: 'newsletter', code: 'Timeout Error: žluťoučký' } as const
  const early = buildAlertKey(alert, new Date('2026-12-16T10:00:00Z'))
  const late = buildAlertKey(alert, new Date('2026-12-16T10:59:59Z'))
  const next = buildAlertKey(alert, new Date('2026-12-16T11:00:00Z'))

  expect(early).toBe(late)
  expect(next).not.toBe(early)
  expect(early).toMatch(/^alert-newsletter-[\x21-\x7e]+$/)
  expect(early.startsWith('alert-newsletter-timeout-error-')).toBe(true)
})

test('stejná dvojice oblast a kód pošle za hodinu jeden e-mail, jiný kód nebo hodina další', async () => {
  const { state, report, settle } = createWorld()

  report({ area: 'stock', code: 'TypeError' })
  report({ area: 'stock', code: 'TypeError', detail: 'jiný detail' })
  report({ area: 'stock', code: 'RangeError' })
  state.time = new Date('2026-12-16T11:05:00Z')
  report({ area: 'stock', code: 'TypeError' })
  await settle()

  expect(state.sent.map(({ idempotencyKey }) => idempotencyKey)).toHaveLength(3)
  expect(new Set(state.sent.map(({ idempotencyKey }) => idempotencyKey)).size).toBe(3)
})

test('detail se loguje, ale do e-mailu nejde', async () => {
  const { state, report, settle } = createWorld()

  report({ area: 'stock', code: 'TypeError', detail: 'jana@osobni.cz' })
  await settle()

  expect(JSON.stringify(state.sent)).not.toContain('osobni.cz')
})

test('selhání odeslání alertu se nešíří a nevyvolá další alert', async () => {
  const rejecting = createWorld({ result: () => Promise.reject(new TypeError('boom')) })
  rejecting.report({ area: 'stock', code: 'TypeError' })
  await expect(rejecting.settle()).resolves.toBeDefined()
  expect(rejecting.state.sent).toHaveLength(1)

  const failing = createWorld({
    result: () => Promise.resolve({ ok: false, code: 'http 500' }),
  })
  failing.report({ area: 'stock', code: 'TypeError' })
  await expect(failing.settle()).resolves.toBeDefined()
  expect(failing.state.sent).toHaveLength(1)
})

test('mimo produkci se nic neodešle', async () => {
  const { state, report, settle } = createWorld({ isEnabled: false })

  report({ area: 'stock', code: 'TypeError' })
  await settle()

  expect(state.sent).toHaveLength(0)
})

test('napojená místa volají reportFailure', () => {
  const wired: Record<string, number> = {
    'src/utils/order/submitOrder.ts': 3,
    'src/utils/order/sendOrderEmails.ts': 1,
    'src/pages/api/prihlaseni-k-odberu.ts': 1,
    'src/utils/stock/getStock.ts': 1,
    'src/pages/api/notion-webhook.ts': 1,
    'src/utils/order/processStatusWebhook.ts': 3,
  }
  for (const [file, minimum] of Object.entries(wired)) {
    const source = readFileSync(file, 'utf8')
    expect(source.match(/reportFailure/g)?.length ?? 0).toBeGreaterThanOrEqual(minimum)
  }
})

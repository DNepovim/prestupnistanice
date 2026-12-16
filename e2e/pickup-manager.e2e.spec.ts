import { createHmac } from 'node:crypto'
import { expect, test } from '@playwright/test'

import type { FailureAlert } from '@/utils/alert/failureEmail'
import type { TransactionalResult } from '@/utils/email/resendTransactional'
import {
  dispatchOrderEmails,
  type OrderEmailDeps,
  type OutgoingEmail,
} from '@/utils/order/dispatchOrderEmails'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import {
  findPickupId,
  getPickupManagerEmail,
  parsePickupManagerEmails,
} from '@/utils/order/pickupManagers'
import {
  processStatusWebhook,
  type StatusOrder,
  type StatusWebhookDeps,
} from '@/utils/order/processStatusWebhook'

const SITE_URL = 'https://example.test'
const KARLIN = 'karlin@example.test'
const REVNICE = 'revnice@example.test'
const MANAGERS = JSON.stringify({ 'praha-karlin': KARLIN, revnice: REVNICE })
const FORBIDDEN = [
  'jana@example.test',
  '+420 777 123 456',
  'Dlouhá 12',
  'Poznámka zákazníka',
  'Firma s. r. o.',
  'notion.so',
]

const placedOrder = (overrides: Partial<PlacedOrder['request']> = {}): PlacedOrder => ({
  orderNumber: 'PS-ABC234',
  summary: {
    items: [
      {
        slug: 'pegas',
        title: 'Pegas',
        author: 'Autor',
        cover: '',
        count: 2,
        unitPrice: 285,
        total: 570,
      },
    ],
    delivery: { id: 'osobni-prevzeti', name: 'Osobní převzetí', price: 0 },
    payment: { id: 'hotovost', name: 'Hotově při převzetí', price: 0 },
    booksTotal: 570,
    total: 570,
  },
  request: {
    items: [{ slug: 'pegas', count: 2 }],
    delivery: 'osobni-prevzeti',
    pickupLocation: 'revnice',
    balikovnaPoint: null,
    payment: 'hotovost',
    customer: {
      firstname: 'Jana',
      surname: 'Nováková',
      email: 'jana@example.test',
      phone: '+420 777 123 456',
      street: 'Dlouhá 12',
      city: 'Praha',
      postcode: '11000',
      needsInvoice: true,
      isCompany: true,
      companyName: 'Firma s. r. o.',
      ico: '12345678',
      dic: 'CZ12345678',
      note: 'Poznámka zákazníka',
      consentTerms: true,
      consentPrivacy: true,
      newsletter: false,
    },
    website: '',
    idempotencyKey: '1234567890abcdef',
    ...overrides,
  },
})

type Sent = OutgoingEmail

const createOrderWorld = (
  managers: string | undefined,
  failFor: (email: OutgoingEmail) => boolean = () => false,
) => {
  const state: { sent: Sent[]; alerts: FailureAlert[] } = { sent: [], alerts: [] }
  const deps: OrderEmailDeps = {
    siteUrl: SITE_URL,
    managerEmails: parsePickupManagerEmails(managers),
    sendEmail: (email): Promise<TransactionalResult> => {
      state.sent = [...state.sent, email]
      return failFor(email)
        ? Promise.reject(new Error('manager boom'))
        : Promise.resolve({ ok: true })
    },
    reportFailure: (alert) => {
      state.alerts = [...state.alerts, alert]
    },
  }
  return { state, deps }
}

test('parsování env: platné, prázdné, neplatný JSON a neplatný e-mail', () => {
  expect(parsePickupManagerEmails(MANAGERS)).toEqual({
    'praha-karlin': KARLIN,
    revnice: REVNICE,
  })
  expect(parsePickupManagerEmails(undefined)).toEqual({})
  expect(parsePickupManagerEmails('')).toEqual({})
  expect(parsePickupManagerEmails('{nejde')).toEqual({})
  expect(parsePickupManagerEmails('["a"]')).toEqual({})
  expect(parsePickupManagerEmails('{"revnice":"neni-email"}')).toEqual({})
  expect(
    parsePickupManagerEmails(`{"revnice":"neni-email","praha-karlin":"${KARLIN}"}`),
  ).toEqual({ 'praha-karlin': KARLIN })
  expect(parsePickupManagerEmails('{"revnice":42}')).toEqual({})
})

test('příjemce se vybírá podle místa a štítek se mapuje na id', () => {
  const managers = parsePickupManagerEmails(MANAGERS)

  expect(getPickupManagerEmail(managers, 'praha-karlin')).toBe(KARLIN)
  expect(getPickupManagerEmail(managers, 'revnice')).toBe(REVNICE)
  expect(getPickupManagerEmail(managers, null)).toBeUndefined()
  expect(findPickupId('Praha-Karlín')).toBe('praha-karlin')
  expect(findPickupId('Řevnice')).toBe('revnice')
  expect(findPickupId('Brno')).toBeUndefined()
  expect(findPickupId('')).toBeUndefined()
})

test('nová objednávka pošle správci místa minimální e-mail s ASCII klíčem', async () => {
  const { state, deps } = createOrderWorld(MANAGERS)

  await dispatchOrderEmails(deps, placedOrder(), 'https://www.notion.so/page')

  const manager = state.sent.filter(({ to }) => to === REVNICE)
  expect(manager).toHaveLength(1)
  const [email] = manager
  expect(email?.idempotencyKey).toBe('order-PS-ABC234-manager-new')
  expect(email?.idempotencyKey).toMatch(/^[\x21-\x7e]+$/)
  for (const part of [email?.html ?? '', email?.text ?? '']) {
    expect(part).toContain('PS-ABC234')
    expect(part).toContain('Pegas')
    expect(part).toContain('2 ks')
    expect(part).toContain('Jana Nováková')
    expect(part).toContain('Hotově při převzetí')
    for (const forbidden of FORBIDDEN) {
      expect(part).not.toContain(forbidden)
    }
  }
  expect(state.sent).toHaveLength(3)
  expect(state.alerts).toEqual([])
})

test('správce druhého místa dostane jen své objednávky', async () => {
  const { state, deps } = createOrderWorld(MANAGERS)

  await dispatchOrderEmails(deps, placedOrder({ pickupLocation: 'praha-karlin' }))

  expect(state.sent.some(({ to }) => to === KARLIN)).toBe(true)
  expect(state.sent.some(({ to }) => to === REVNICE)).toBe(false)
})

test('jiná doprava nebo chybějící mapa neposílá správci nic a nic se nerozbije', async () => {
  const other = createOrderWorld(MANAGERS)
  await dispatchOrderEmails(
    other.deps,
    placedOrder({ delivery: 'balikovna-adresa', pickupLocation: null }),
  )
  const missing = createOrderWorld(undefined)
  await dispatchOrderEmails(missing.deps, placedOrder())
  const invalid = createOrderWorld('{nejde')
  await dispatchOrderEmails(invalid.deps, placedOrder())

  for (const { state } of [other, missing, invalid]) {
    expect(state.sent.map(({ idempotencyKey }) => idempotencyKey)).toEqual(
      expect.not.arrayContaining(['order-PS-ABC234-manager-new']),
    )
    expect(state.sent).toHaveLength(2)
    expect(state.alerts).toEqual([])
  }
})

test('selhání e-mailu správci nezastaví zákaznický e-mail a je nahlášeno', async () => {
  const { state, deps } = createOrderWorld(MANAGERS, ({ to }) => to === REVNICE)

  await dispatchOrderEmails(deps, placedOrder())

  expect(state.sent.some(({ to }) => to === 'jana@example.test')).toBe(true)
  expect(state.alerts).toEqual([
    { area: 'order-email-manager', code: 'Error', orderNumber: 'PS-ABC234' },
  ])
})

const SECRET = 'secret_test_verification_token'
const PAGE_ID = 'page-1'
const eventBody = JSON.stringify({
  type: 'page.properties_updated',
  entity: { id: PAGE_ID, type: 'page' },
})

const createStatusWorld = (
  initial: Partial<StatusOrder> = {},
  failManager = false,
  managers: string | undefined = MANAGERS,
) => {
  const state: { sent: OutgoingEmail[]; marks: string[]; alerts: FailureAlert[] } = {
    sent: [],
    marks: [],
    alerts: [],
  }
  const order: StatusOrder = {
    pageId: PAGE_ID,
    orderNumber: '2026-0042',
    email: 'jana@example.test',
    status: 'Zaplaceno',
    notifiedStatus: '',
    delivery: 'Osobní převzetí',
    handover: 'Řevnice',
    ...initial,
  }
  const deps: StatusWebhookDeps = {
    secret: SECRET,
    siteUrl: SITE_URL,
    managerEmails: parsePickupManagerEmails(managers),
    readOrder: () => Promise.resolve(order),
    sendEmail: (email) => {
      state.sent = [...state.sent, email]
      return failManager && email.to === REVNICE
        ? Promise.resolve({ ok: false, code: 'http 500' })
        : Promise.resolve({ ok: true })
    },
    markNotified: (_pageId, status) => {
      state.marks = [...state.marks, status]
      return Promise.resolve()
    },
    reportFailure: (alert) => {
      state.alerts = [...state.alerts, alert]
    },
  }
  return { state, deps }
}

const sign = (body: string, secret = SECRET) =>
  `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`

const deliver = (deps: StatusWebhookDeps) =>
  processStatusWebhook(deps, { rawBody: eventBody, signature: sign(eventBody) })

test('změna stavu pošle správci stručný e-mail s číslem a stavem', async () => {
  const { state, deps } = createStatusWorld()

  expect(await deliver(deps)).toBe(200)

  const email = state.sent.find(({ to }) => to === REVNICE)
  expect(email?.idempotencyKey).toBe('order-2026-0042-manager-status-paid')
  expect(email?.idempotencyKey).toMatch(/^[\x21-\x7e]+$/)
  for (const part of [email?.html ?? '', email?.text ?? '']) {
    expect(part).toContain('2026-0042')
    expect(part).toContain('Zaplaceno')
    expect(part).not.toContain('jana@example.test')
    expect(part).not.toContain('Jana')
  }
  expect(state.sent.some(({ to }) => to === 'jana@example.test')).toBe(true)
  expect(state.marks).toEqual(['Zaplaceno'])
})

test('klíče stavů Odesláno a Zrušeno jsou shipped a cancelled', async () => {
  const shipped = createStatusWorld({ status: 'Odesláno' })
  const cancelled = createStatusWorld({ status: 'Zrušeno', handover: 'Praha-Karlín' })
  await deliver(shipped.deps)
  await deliver(cancelled.deps)

  expect(shipped.state.sent.map(({ idempotencyKey }) => idempotencyKey)).toContain(
    'order-2026-0042-manager-status-shipped',
  )
  expect(cancelled.state.sent.map(({ idempotencyKey }) => idempotencyKey)).toContain(
    'order-2026-0042-manager-status-cancelled',
  )
  expect(cancelled.state.sent.some(({ to }) => to === KARLIN)).toBe(true)
})

test('jiná doprava, nepoznané místo nebo chybějící mapa neposílá správci nic', async () => {
  const worlds = [
    createStatusWorld({ delivery: 'Balíkovna – výdejna', handover: 'Řevnice' }),
    createStatusWorld({ handover: 'Brno' }),
    createStatusWorld({}, false, ''),
    createStatusWorld({ notifiedStatus: 'Zaplaceno' }),
  ]
  for (const { deps } of worlds) {
    expect(await deliver(deps)).toBe(200)
  }

  for (const { state } of worlds) {
    expect(
      state.sent.some(({ idempotencyKey }) => idempotencyKey.includes('manager')),
    ).toBe(false)
  }
})

test('selhání e-mailu správci nezastaví zákaznický e-mail ani zápis stavu', async () => {
  const { state, deps } = createStatusWorld({}, true)

  expect(await deliver(deps)).toBe(200)

  expect(state.sent.some(({ to }) => to === 'jana@example.test')).toBe(true)
  expect(state.marks).toEqual(['Zaplaceno'])
  expect(state.alerts).toEqual([
    { area: 'order-email-manager', code: 'http 500', orderNumber: '2026-0042' },
  ])
})

test('zdržení e-mailu správci nezdrží zákaznický e-mail ani zápis stavu', async () => {
  const { state, deps } = createStatusWorld()
  const gate = Promise.withResolvers<boolean>()
  const done = deliver({
    ...deps,
    sendEmail: async (email) => {
      if (email.to === REVNICE) {
        await gate.promise
      }
      return deps.sendEmail(email)
    },
  })

  await expect.poll(() => state.marks).toEqual(['Zaplaceno'])
  expect(state.sent.some(({ to }) => to === 'jana@example.test')).toBe(true)
  expect(state.sent.some(({ to }) => to === REVNICE)).toBe(false)

  gate.resolve(true)
  expect(await done).toBe(200)
  expect(state.sent.some(({ to }) => to === REVNICE)).toBe(true)
})

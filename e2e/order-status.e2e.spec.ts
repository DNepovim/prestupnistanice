import { expect, test } from '@playwright/test'

import { buildOrderProperties } from '@/utils/order/notion/buildOrder'
import { renderOrderEmail } from '@/utils/order/orderEmail'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import { renderOrderStatusEmail } from '@/utils/order/orderStatusEmail'
import { buildStatusLinkSection } from '@/utils/order/orderStatusLink'
import { buildOrderStatusView } from '@/utils/order/orderStatusView'
import { createOrderToken, isOrderToken } from '@/utils/order/orderToken'

const SITE = 'https://example.test'
const TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWx'

const text = (content: string) => ({
  rich_text: [{ plain_text: content }],
})

const orderRow = (status: string, delivery: string, handover = '') => ({
  id: 'order-page',
  properties: {
    'Číslo objednávky': { title: [{ plain_text: 'PS-ABC234' }] },
    Stav: { status: { name: status } },
    Jméno: text('Jana Nováková'),
    'E-mail': { email: 'jana@example.test' },
    Telefon: { phone_number: '+420777111222' },
    Adresa: text('Dlouhá 1, 110 00 Praha'),
    Poznámka: text('Zvonit u vrat'),
    Firma: text('Tajná s.r.o.'),
    IČO: text('12345678'),
    DIČ: text('CZ12345678'),
    Doprava: { select: { name: delivery } },
    Platba: { select: { name: 'Převodem' } },
    Celkem: { number: 620 },
    'Místo převzetí': text(handover),
  },
})

const itemRows = [
  {
    id: 'item-1',
    properties: {
      Název: { title: [{ plain_text: 'PS-ABC234 · Pegas' }] },
      Množství: { number: 2 },
      'Cena za kus': { number: 285 },
    },
  },
]

const PERSONAL = [
  'Jana',
  'Nováková',
  'jana@example.test',
  '777111222',
  'Dlouhá',
  'Zvonit',
  'Tajná',
  '12345678',
  'CZ12345678',
]

test('stránka stavu neobsahuje žádné osobní údaje', () => {
  const view = buildOrderStatusView(
    orderRow('Zaplaceno', 'Balíkovna na adresu'),
    itemRows,
  )
  const serialized = JSON.stringify(view)
  PERSONAL.forEach((value) => {
    expect(serialized).not.toContain(value)
  })
  expect(view.orderNumber).toBe('PS-ABC234')
  expect(view.total).toBe(620)
  expect(view.payment).toBe('Převodem')
  expect(view.items).toEqual([{ title: 'Pegas', count: 2, unitPrice: 285 }])
})

test('každý stav má srozumitelný text', () => {
  const titles = ['Nová', 'Zaplaceno', 'Odesláno', 'Zrušeno', 'Něco nového'].map(
    (status) => buildOrderStatusView(orderRow(status, 'Osobní převzetí'), itemRows),
  )
  titles.forEach((view) => {
    expect(view.statusTitle).not.toBe('')
    expect(view.statusSentence.length).toBeGreaterThan(20)
  })
  expect(new Set(titles.map((view) => view.statusSentence)).size).toBe(5)
  expect(titles[0]?.statusSentence).toContain('přijali')
  expect(titles[2]?.statusSentence).toContain('odesláno')
})

test('místo převzetí podle typu dopravy', () => {
  const pickup = buildOrderStatusView(
    orderRow('Nová', 'Osobní převzetí', 'Praha-Karlín'),
    itemRows,
  )
  const point = buildOrderStatusView(
    orderRow('Nová', 'Balíkovna – výdejna', 'Balíkovna Praha 8'),
    itemRows,
  )
  const address = buildOrderStatusView(
    orderRow('Nová', 'Balíkovna na adresu', 'Dlouhá 1, 110 00 Praha'),
    itemRows,
  )
  expect(pickup.handover).toBe('Praha-Karlín')
  expect(point.handover).toBe('Balíkovna Praha 8')
  expect(address.handover).toBe('Doručení Balíkovnou na vaši adresu')
  expect(JSON.stringify(address)).not.toContain('Dlouhá')
})

test('token se generuje dlouhý, unikátní a projde validací', () => {
  const tokens = Array.from({ length: 50 }, createOrderToken)
  tokens.forEach((token) => {
    expect(token.length).toBeGreaterThanOrEqual(24)
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(isOrderToken(token)).toBe(true)
  })
  expect(new Set(tokens).size).toBe(50)
})

test('neplatný token neprojde validací', () => {
  const invalid = [
    undefined,
    '',
    'krátký',
    'a'.repeat(23),
    'a'.repeat(65),
    `${TOKEN}/../x`,
    `${TOKEN}!`,
    `${TOKEN} `,
    `${TOKEN}\n`,
    'Čeština'.repeat(5),
  ]
  invalid.forEach((value) => {
    expect(isOrderToken(value)).toBe(false)
  })
  expect(isOrderToken(TOKEN)).toBe(true)
})

test('token se zapisuje do vlastností stránky objednávky', () => {
  const placed = placedOrder()
  const properties = buildOrderProperties(placed, TOKEN)
  expect(JSON.stringify(properties)).toContain(TOKEN)
})

const placedOrder = (token?: string): PlacedOrder => ({
  orderNumber: 'PS-ABC234',
  token,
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
    payment: { id: 'prevodem', name: 'Převodem', price: 0 },
    booksTotal: 570,
    total: 570,
  },
  request: {
    items: [{ slug: 'pegas', count: 2 }],
    delivery: 'osobni-prevzeti',
    pickupLocation: 'praha-karlin',
    balikovnaPoint: null,
    payment: 'prevodem',
    customer: {
      firstname: 'Jana',
      surname: 'Nováková',
      email: 'jana@example.test',
      phone: '',
      street: '',
      city: '',
      postcode: '',
      needsInvoice: false,
      isCompany: false,
      companyName: '',
      ico: '',
      dic: '',
      note: '',
      consentTerms: true,
      consentPrivacy: true,
      newsletter: false,
    },
    website: '',
    idempotencyKey: 'abcdefghijklmnop',
  },
})

test('potvrzovací e-mail obsahuje odkaz na stav, bez tokenu ho vynechá', () => {
  const url = `${SITE}/objednavka/${TOKEN}`
  const withToken = renderOrderEmail(placedOrder(TOKEN), SITE)
  expect(withToken.html).toContain(url)
  expect(withToken.text).toContain(url)
  expect(withToken.text).toContain('STAV OBJEDNÁVKY')

  const without = renderOrderEmail(placedOrder(), SITE)
  expect(without.html).not.toContain('/objednavka/')
  expect(without.text).not.toContain('/objednavka/')
})

test('stavový e-mail obsahuje odkaz na stav, bez tokenu ho vynechá', () => {
  const url = `${SITE}/objednavka/${TOKEN}`
  const withToken = renderOrderStatusEmail({
    orderNumber: 'PS-ABC234',
    status: 'Odesláno',
    siteUrl: SITE,
    token: TOKEN,
  })
  expect(withToken.html).toContain(url)
  expect(withToken.text).toContain(url)

  const without = renderOrderStatusEmail({
    orderNumber: 'PS-ABC234',
    status: 'Odesláno',
    siteUrl: SITE,
  })
  expect(without.html).not.toContain('/objednavka/')
  expect(without.text).not.toContain('/objednavka/')
})

test('odkaz se nevytváří pro prázdný token', () => {
  expect(buildStatusLinkSection(SITE, '')).toEqual([])
  expect(buildStatusLinkSection(SITE, undefined)).toEqual([])
})

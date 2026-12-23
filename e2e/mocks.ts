import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'

import { ORDER_STORAGE_KEY } from '@/configs/order'
import { routes } from '@/routes'
import { orderResultSchema, type OrderResult } from '@/utils/order/orderSchema'
import { stockMapSchema, type StockMap } from '@/utils/stock/types'

const DIST = join(import.meta.dirname, '..', 'dist', 'client')
const BASE_ORIGIN = `http://localhost:${process.env.E2E_PORT ?? '4540'}`

const EMPTY_SCRIPT = { status: 200, contentType: 'text/javascript', body: '' }

const BOT_CHALLENGE_SCRIPT = 'window.V_C.push({ b: 1, d: 0 })'

const asJson = (status: number, body: unknown) => ({
  status,
  contentType: 'application/json; charset=utf-8',
  body: JSON.stringify(body),
})

export const ORDERED_BOOK = {
  slug: 'svet-mlceni',
  title: 'Svět mlčení',
} as const

export const buildOrderResult = (): OrderResult =>
  orderResultSchema.parse({
    orderNumber: '2026-0042',
    summary: {
      items: [
        {
          slug: ORDERED_BOOK.slug,
          title: ORDERED_BOOK.title,
          author: 'Max Picard',
          cover: '/favicon.svg',
          count: 2,
          unitPrice: 250,
          total: 500,
        },
      ],
      delivery: { id: 'osobni-prevzeti', name: 'Osobní převzetí', price: 0 },
      payment: { id: 'hotovost', name: 'Hotově při převzetí', price: 0 },
      booksTotal: 500,
      total: 500,
    },
  })

export const TRANSFER_ORDER_NUMBER = 'PS-48213907'

export const buildTransferOrderResult = (): OrderResult => {
  const result = buildOrderResult()
  return orderResultSchema.parse({
    ...result,
    orderNumber: TRANSFER_ORDER_NUMBER,
    summary: {
      ...result.summary,
      payment: { id: 'prevodem', name: 'Převodem na účet', price: 0 },
    },
  })
}

export const stubStock = async (page: Page, stock: StockMap) => {
  const body = stockMapSchema.parse(stock)
  await page.route(`**${routes.api.stock()}`, (route) => route.fulfill(asJson(200, body)))
}

export const stubOrder = async (
  page: Page,
  response: { status: number; body: unknown },
  until?: Promise<unknown>,
) => {
  await page.route(`**${routes.api.order()}`, async (route) => {
    await until
    await route.fulfill(asJson(response.status, response.body))
  })
}

export const stubNewsletter = async (
  page: Page,
  response: { status: number; body: unknown },
  until?: Promise<unknown>,
) => {
  await page.route(`**${routes.api.newsletter()}`, async (route) => {
    await until
    await route.fulfill(asJson(response.status, response.body))
  })
}

export const stubDefaults = async (page: Page) => {
  await page.route(
    (url) => url.origin !== BASE_ORIGIN,
    (route) => route.fulfill(EMPTY_SCRIPT),
  )
  await page.route('**/_vercel/**', (route) => route.fulfill(EMPTY_SCRIPT))
  await page.route('**/a-4-a/c.js*', (route) =>
    route.fulfill({ ...EMPTY_SCRIPT, body: BOT_CHALLENGE_SCRIPT }),
  )
  await page.route('**/api/**', (route) =>
    route.fulfill(asJson(501, { error: 'not-mocked' })),
  )
  await stubStock(page, {})
  await page.route(`**${routes.api.kosmasStatus('*')}`, (route) =>
    route.fulfill(asJson(200, { status: 'available', price: 299 })),
  )
}

const findAsset = (prefix: string) => {
  const assets = readdirSync(join(DIST, '_astro'))
  const found = assets.find(
    (name) => name.startsWith(`${prefix}.`) && name.endsWith('.js'),
  )
  if (found === undefined) {
    throw new Error(`V dist/client/_astro chybí ${prefix}.`)
  }
  return `/_astro/${found}`
}

const ORDER_FLOW_ISLAND = /<astro-island[^>]*component-url="[^"]*OrderFlow[^"]*"[^>]*>/

const THANKS_OPTIONS = '{&quot;name&quot;:&quot;OrderThanks&quot;,&quot;value&quot;:true}'

const toThanksIsland = (tag: string) =>
  tag
    .replace(/component-url="[^"]*"/, `component-url="${findAsset('OrderThanks')}"`)
    .replace(/ props="[^"]*"/, ' props="{}"')
    .replace(/opts="[^"]*"/, `opts="${THANKS_OPTIONS}"`)

const toThanksPage = (cartHtml: string) =>
  cartHtml
    .replace(ORDER_FLOW_ISLAND, toThanksIsland)
    .replace(/>\s*Objednávka\s*<\/h1>/, '>Děkujeme</h1>')

export const stubThanksPage = async (page: Page) => {
  const cartHtml = readFileSync(join(DIST, 'kosik', 'index.html'), 'utf8')
  await page.route(`**${routes.thanks()}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: toThanksPage(cartHtml),
    }),
  )
}

export const seedOrderResult = async (page: Page, result: OrderResult) => {
  await page.addInitScript(
    ([key, value]) => {
      window.sessionStorage.setItem(key, value)
    },
    [ORDER_STORAGE_KEY, JSON.stringify(result)] as const,
  )
}

export const seedCart = async (
  page: Page,
  items: readonly { slug: string; count: number }[],
) => {
  await page.addInitScript(
    ([key, value]) => {
      if (window.localStorage.getItem(key) === null) {
        window.localStorage.setItem(key, value)
      }
    },
    ['cart:v1', JSON.stringify(items)] as const,
  )
}

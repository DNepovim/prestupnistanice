import { readFileSync } from 'node:fs'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { parse } from 'svelte/compiler'

import { BANK_ACCOUNT } from '@/consts'
import { createOrderNumber, getVariableSymbol } from '@/utils/order/orderNumber'
import { getIbanFromAccount } from '@/utils/payment/iban'
import { createSpayd, toSpaydMessage } from '@/utils/payment/spayd'

import { expect, test } from './fixtures'
import { waitForOnlyIslands } from './islands'
import { buildTransferOrderResult, seedOrderResult, TRANSFER_ORDER_NUMBER } from './mocks'

const EXPECTED_IBAN = 'CZ5203000000000311384478'
const EXPECTED_PAYLOAD =
  'SPD*1.0*ACC:CZ5203000000000311384478*AM:500.00*CC:CZK*X-VS:48213907*MSG:PRESTUPNI STANICE ESHOP PS-48213907'

test('iban: účet ze zápatí dává platný IBAN', () => {
  expect(getIbanFromAccount(BANK_ACCOUNT)).toBe(EXPECTED_IBAN)
})

test('iban: účet s předčíslím a neplatný vstup', () => {
  expect(getIbanFromAccount('19-2000145399/0800')).toBe('CZ6508000000192000145399')
  expect(getIbanFromAccount('není účet')).toBeUndefined()
})

test('spayd: úplná platba a vynechání nepovinných polí', () => {
  expect(
    createSpayd({
      amount: 500,
      variableSymbol: '48213907',
      message: 'Přestupní stanice eshop PS-48213907',
    }),
  ).toBe(EXPECTED_PAYLOAD)
  expect(createSpayd({ message: 'Podpora vydání: Svět*mlčení' })).toBe(
    'SPD*1.0*ACC:CZ5203000000000311384478*CC:CZK*MSG:PODPORA VYDANI: SVET MLCENI',
  )
})

test('spayd: zpráva je bez diakritiky, bez hvězdičky a nejvýše 60 znaků', () => {
  const message = toSpaydMessage(`Žluťoučký * kůň ${'úpěl '.repeat(30)}`)
  expect(message).toMatch(/^[A-Z0-9 .,:/_-]+$/)
  expect(message.length).toBeLessThanOrEqual(60)
})

test('číslo objednávky: PS- a osm číslic, variabilní symbol jen u nového formátu', () => {
  const orderNumber = createOrderNumber()
  expect(orderNumber).toMatch(/^PS-\d{8}$/)
  expect(getVariableSymbol(orderNumber)).toBe(orderNumber.slice(3))
  expect(getVariableSymbol('PS-V48GY8')).toBeUndefined()
  expect(getVariableSymbol('2026-0042')).toBeUndefined()
})

test('poděkování: QR platba převodem nese SPAYD a jde naskenovat', async ({ page }) => {
  await seedOrderResult(page, buildTransferOrderResult())
  await page.goto('/dekujeme')
  await waitForOnlyIslands(page)

  const qr = page.getByRole('img', { name: /QR kód pro platbu/ })
  await expect(qr).toHaveAttribute('data-payload', EXPECTED_PAYLOAD)
  await expect(qr).toHaveAccessibleName(/částka 500\sKč, variabilní symbol 48213907/)
  await expect(page.getByText('Variabilní symbol')).toBeVisible()
  await expect(
    page.getByText(`PRESTUPNI STANICE ESHOP ${TRANSFER_ORDER_NUMBER}`),
  ).toBeVisible()
  await expect(page.getByText(/Ukázkový QR/)).toHaveCount(0)

  const png = PNG.sync.read(await qr.screenshot())
  const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height)
  expect(decoded?.data).toBe(EXPECTED_PAYLOAD)
})

test('poděkování: u hotovosti se QR nezobrazí', async ({ page }) => {
  await seedOrderResult(page, {
    ...buildTransferOrderResult(),
    summary: {
      ...buildTransferOrderResult().summary,
      payment: { id: 'hotovost', name: 'Hotově při převzetí', price: 0 },
    },
  })
  await page.goto('/dekujeme')
  await waitForOnlyIslands(page)

  await expect(page.getByRole('img', { name: /QR kód pro platbu/ })).toHaveCount(0)
})

type SvelteNode = { type: string; name?: string; attributes?: { name: string }[] }

const collectPaymentQrAttributes = (node: unknown): string[][] => {
  if (typeof node !== 'object' || node === null) {
    return []
  }
  const found: string[][] = []
  const candidate = node as SvelteNode
  if (candidate.type === 'Component' && candidate.name === 'PaymentQr') {
    found.push((candidate.attributes ?? []).map(({ name }) => name))
  }
  Object.values(node).forEach((child: unknown) => {
    found.push(
      ...(Array.isArray(child)
        ? child.flatMap(collectPaymentQrAttributes)
        : collectPaymentQrAttributes(child)),
    )
  })
  return found
}

test('QR: každé použití PaymentQr předává jen payload a description', () => {
  const sources = [
    'src/components/order/OrderThanks.svelte',
    'src/components/funding/FundingPanel.svelte',
  ]
  sources.forEach((file) => {
    const ast = parse(readFileSync(file, 'utf8'), { modern: true })
    expect(collectPaymentQrAttributes(ast.fragment), file).toEqual([
      ['payload', 'description'],
    ])
  })
})

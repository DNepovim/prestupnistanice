import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { waitForOnlyIslands } from './islands'
import { buildOrderResult, ORDERED_BOOK, seedCart, stubOrder, stubStock } from './mocks'

const OUT_OF_STOCK_MESSAGE = 'Svět mlčení: skladem už je jen 1 ks.'

const openFilledOrder = async (page: Page) => {
  await seedCart(page, [{ slug: ORDERED_BOOK.slug, count: 2 }])
  await page.goto('/kosik')
  await waitForOnlyIslands(page)
}

const fillOrder = async (page: Page) => {
  await page.getByRole('radio', { name: /Osobní převzetí/ }).check()
  await page.getByRole('radio', { name: 'Řevnice' }).check({ force: true })
  await page.getByRole('radio', { name: /Hotově při převzetí/ }).check()
  await page.locator('#f-firstname').fill('Jana')
  await page.locator('#f-surname').fill('Nováková')
  await page.locator('#f-email').fill('jana@example.test')
  await page.getByRole('checkbox', { name: /obchodními podmínkami/ }).check()
  await page.getByRole('checkbox', { name: /zpracováním osobních údajů/ }).check()
}

const submit = (page: Page) =>
  page.getByRole('button', { name: /Objednat s povinností platby/ }).click()

test('objednávka: úspěšný průchod až na poděkování', async ({ page }) => {
  const result = buildOrderResult()
  await stubStock(page, { [ORDERED_BOOK.slug]: { skladem: 20, dostupnost: 'available' } })
  await stubOrder(page, { status: 200, body: result })
  await openFilledOrder(page)
  await fillOrder(page)
  await submit(page)

  await expect(page).toHaveURL(/\/dekujeme$/)
  await expect(page.getByRole('heading', { name: 'Děkujeme', level: 1 })).toBeVisible()
  await expect(page.getByText(result.orderNumber).first()).toBeVisible()
  expect(await page.evaluate(() => window.localStorage.getItem('cart:v1'))).toBe('[]')
})

test('objednávka: nevyplněný formulář ukáže chyby a neodešle', async ({ page }) => {
  await openFilledOrder(page)
  await submit(page)

  await expect(page.locator('#e-delivery')).toBeVisible()
  await expect(page).toHaveURL(/\/kosik$/)
})

test('objednávka: 409 out-of-stock zobrazí zprávu a zůstane v košíku', async ({
  page,
}) => {
  await stubStock(page, { [ORDERED_BOOK.slug]: { skladem: 20, dostupnost: 'available' } })
  await stubOrder(page, {
    status: 409,
    body: { error: 'out-of-stock', message: OUT_OF_STOCK_MESSAGE },
  })
  await openFilledOrder(page)
  await fillOrder(page)
  await submit(page)

  await expect(page.getByText(OUT_OF_STOCK_MESSAGE)).toBeVisible()
  await expect(page).toHaveURL(/\/kosik$/)
  await expect(
    page.getByRole('button', { name: /Objednat s povinností platby/ }),
  ).toBeEnabled()
})

test('objednávka: během odesílání je tlačítko busy a druhý klik nic neodešle', async ({
  page,
}) => {
  const { promise: released, resolve: release } = Promise.withResolvers<boolean>()
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/objednavka')) {
      requests.push(request.url())
    }
  })
  await stubStock(page, { [ORDERED_BOOK.slug]: { skladem: 20, dostupnost: 'available' } })
  await stubOrder(
    page,
    { status: 409, body: { error: 'out-of-stock', message: OUT_OF_STOCK_MESSAGE } },
    released,
  )
  await openFilledOrder(page)
  await fillOrder(page)
  await submit(page)

  const busyButton = page.getByRole('button', { name: 'Odesílám…' })
  await expect(busyButton).toHaveAttribute('aria-busy', 'true')
  await expect(busyButton).toHaveAttribute('aria-disabled', 'true')
  await expect(busyButton).toHaveJSProperty('disabled', false)
  await busyButton.focus()
  await expect(busyButton).toBeFocused()
  await busyButton.click({ force: true })
  await page.keyboard.press('Enter')
  expect(requests).toHaveLength(1)

  release(true)
  const idleButton = page.getByRole('button', { name: /Objednat s povinností platby/ })
  await expect(idleButton).toBeVisible()
  await expect(idleButton).not.toHaveAttribute('aria-busy', 'true')
  await expect(idleButton).not.toHaveAttribute('aria-disabled', 'true')
})

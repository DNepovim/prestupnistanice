import type { Page } from '@playwright/test'

import { expectAccessible } from './assertions'
import { expect, test } from './fixtures'
import { waitForEagerIslands, waitForOnlyIslands } from './islands'
import {
  buildOrderResult,
  buildTransferOrderResult,
  ORDERED_BOOK,
  seedCart,
  seedOrderResult,
  stubStock,
} from './mocks'

const MOBILE_MAX_WIDTH = 600

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < MOBILE_MAX_WIDTH

test('stav: modal vyhledávání', async ({ page }) => {
  await page.goto('/')
  await waitForEagerIslands(page)
  await page.getByRole('button', { name: 'Vyhledávání' }).click()
  await expect(page.getByRole('dialog', { name: /Vyhledávání/ })).toBeVisible()
  await page.getByRole('combobox').fill('mlčení')
  await expect(page.getByRole('option').first()).toBeVisible()

  if (!isMobile(page)) {
    await page
      .getByRole('dialog', { name: /Vyhledávání/ })
      .getByRole('button', { name: 'Svět mlčení', includeHidden: true })
      .hover()
  }
  await expectAccessible(page, 'stav:vyhledavani')
})

test('stav: modal PDF recenze', async ({ page }) => {
  await page.goto('/knihy/svet-mlceni')
  await waitForEagerIslands(page)
  await page.locator('[data-pdf-open]').first().click()
  await expect(page.locator('dialog[data-pdf-dialog][open]')).toBeVisible()

  await expectAccessible(page, 'stav:recenze-pdf')
})

test('stav: modal ukázky knihy', async ({ page }) => {
  test.skip(isMobile(page), 'Na mobilu se modal ukázky nenabízí')
  await page.goto('/knihy/lidska-geneze')
  await waitForEagerIslands(page)
  const zoom = page.getByRole('button', { name: 'Zvětšit', exact: true })
  await zoom.scrollIntoViewIfNeeded()
  await zoom.click()
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  await expect(dialog.locator('.stf__parent')).toBeVisible()
  await dialog.getByRole('button', { name: /další/ }).click()
  await expect(dialog.getByRole('status')).toContainText(/stran[ay] \d/)

  await expectAccessible(page, 'stav:ukazka-modal')
})

test('stav: mobilní menu', async ({ page }) => {
  test.skip(!isMobile(page), 'Menu je jen v mobilní šířce')
  await page.goto('/')
  await waitForEagerIslands(page)
  await page.getByRole('button', { name: 'obsah' }).click()
  await expect(page.getByRole('navigation', { name: 'Hlavní navigace' })).toBeVisible()

  await expectAccessible(page, 'stav:mobilni-menu')
})

test('stav: košík s položkou', async ({ page }) => {
  await stubStock(page, { [ORDERED_BOOK.slug]: { skladem: 20, dostupnost: 'available' } })
  await seedCart(page, [{ slug: ORDERED_BOOK.slug, count: 2 }])
  await page.goto('/kosik')
  await waitForOnlyIslands(page)
  await expect(page.getByRole('heading', { name: ORDERED_BOOK.title })).toBeVisible()

  await expectAccessible(page, 'stav:kosik-s-polozkou')
})

test('stav: formulář objednávky s chybami', async ({ page }) => {
  await seedCart(page, [{ slug: ORDERED_BOOK.slug, count: 1 }])
  await page.goto('/kosik')
  await waitForOnlyIslands(page)
  await page.getByRole('button', { name: /Objednat s povinností platby/ }).click()
  await expect(page.getByRole('alert').first()).toBeVisible()

  await expectAccessible(page, 'stav:objednavka-chyby')
})

test('stav: poděkování se sessionStorage', async ({ page }) => {
  await seedOrderResult(page, buildOrderResult())
  await page.goto('/dekujeme')
  await waitForOnlyIslands(page)
  await expect(page.getByText(buildOrderResult().orderNumber).first()).toBeVisible()

  await expectAccessible(page, 'stav:dekujeme')
})

test('stav: poděkování s QR platbou převodem', async ({ page }) => {
  await seedOrderResult(page, buildTransferOrderResult())
  await page.goto('/dekujeme')
  await waitForOnlyIslands(page)
  await expect(page.getByRole('img', { name: /QR kód pro platbu/ })).toBeVisible()

  await expectAccessible(page, 'stav:dekujeme-qr')
})

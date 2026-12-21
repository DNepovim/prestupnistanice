import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

const BOOK_URL = '/knihy/lidska-geneze'
const TOTAL_PAGES = 6

const openSample = async (page: Page) => {
  await page.goto(BOOK_URL)
  await waitForEagerIslands(page)
  const zoom = page.getByRole('button', { name: 'Zvětšit', exact: true })
  await zoom.scrollIntoViewIfNeeded()
  await expect(zoom).toBeVisible()
  await page.waitForFunction(
    () =>
      document.querySelector('astro-island[component-url*="BookFlip"]:not([ssr])') !==
      null,
  )
  return zoom
}

test('ukázka: modal se otevře tlačítkem i klikem a zavře Esc, křížkem i pozadím', async ({
  page,
}) => {
  const zoom = await openSample(page)
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })

  await zoom.click()
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Lidská geneze' })).toBeVisible()
  await expect(dialog.getByRole('status')).toContainText(
    new RegExp(`z ${String(TOTAL_PAGES)}`),
  )
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(zoom).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')

  await zoom.click()
  await dialog.getByRole('button', { name: 'Zavřít' }).click()
  await expect(dialog).toBeHidden()

  await zoom.click()
  await page.mouse.click(8, 400)
  await expect(dialog).toBeHidden()

  await page
    .getByRole('group', { name: /Ukázka z knihy/ })
    .first()
    .click()
  await expect(dialog).toBeVisible()
})

test('ukázka: listování tlačítky, šipkami a Home/End a stav disabled', async ({
  page,
}) => {
  await openSample(page)
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  await page.getByRole('button', { name: 'Zvětšit', exact: true }).click()
  const status = dialog.getByRole('status')
  const previous = dialog.getByRole('button', { name: /předchozí/ })
  const next = dialog.getByRole('button', { name: /další/ })

  await expect(previous).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toHaveAttribute('aria-disabled', 'false')
  await expect(status).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)

  await next.click()
  await expect(status).toContainText(`strany 2–3 z ${String(TOTAL_PAGES)}`)
  await expect(previous).toHaveAttribute('aria-disabled', 'false')

  await page.keyboard.press('ArrowRight')
  await expect(status).toContainText(`strany 4–5 z ${String(TOTAL_PAGES)}`)
  await page.keyboard.press('ArrowLeft')
  await expect(status).toContainText(`strany 2–3 z ${String(TOTAL_PAGES)}`)

  await page.keyboard.press('End')
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toBeVisible()
  await next.focus()
  await expect(next).toBeFocused()
  await expect(status).toContainText(`strana 6 z ${String(TOTAL_PAGES)}`)

  await page.keyboard.press('Home')
  await expect(previous).toHaveAttribute('aria-disabled', 'true')
  await expect(status).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)
})

test('ukázka: pod ukázkou na stránce není text s počtem stran a listuje se i tam', async ({
  page,
}) => {
  await openSample(page)
  const group = page.getByRole('group', { name: /Ukázka z knihy/ })
  const inlineStatus = page.locator('p[role=status].sr-only')

  await expect(
    page.locator(':not(.sr-only)', { hasText: /^stran[ay] \d+(–\d+)? z \d+$/i }),
  ).toHaveCount(0)
  await expect(group.first()).toBeVisible()
  await page.getByRole('button', { name: /další/ }).first().click()
  await expect(inlineStatus).toContainText(`strany 2–3 z ${String(TOTAL_PAGES)}`)
})

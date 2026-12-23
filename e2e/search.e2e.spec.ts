import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

test('vyhledávání: nalezení knihy a přechod na detail', async ({ page }) => {
  await page.goto('/')
  await waitForEagerIslands(page)

  await page.getByRole('button', { name: 'Vyhledávání' }).click()
  const dialog = page.getByRole('dialog', { name: /Vyhledávání/ })
  await expect(dialog).toBeVisible()

  await dialog.getByRole('combobox').fill('Svět mlčení')
  await dialog
    .getByRole('option', { name: /Svět mlčení/ })
    .first()
    .click()

  await expect(page).toHaveURL(/\/knihy\/svet-mlceni$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Svět mlčení')
})

test('vyhledávání: Escape dialog zavře', async ({ page }) => {
  await page.goto('/')
  await waitForEagerIslands(page)

  await page.getByRole('button', { name: 'Vyhledávání' }).click()
  const dialog = page.getByRole('dialog', { name: /Vyhledávání/ })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})

const openSearch = async (page: Page) => {
  await page.goto('/')
  await waitForEagerIslands(page)
  await page.getByRole('button', { name: 'Vyhledávání' }).click()
  const dialog = page.getByRole('dialog', { name: /Vyhledávání/ })
  await expect(dialog).toBeVisible()
  return dialog
}

test('vyhledávání: karta knihy je nad pruhem jen při hoveru', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 728 })
  const dialog = await openSearch(page)
  const segment = dialog.getByRole('button', { name: 'Svět mlčení', includeHidden: true })
  const card = dialog.locator('p', { hasText: 'Svět mlčení' }).filter({
    has: page.locator('xpath=self::p[contains(@class,"font-extrabold")]'),
  })

  await expect(card).toHaveCount(0)

  await segment.hover()
  await expect(card).toBeVisible()

  await page.mouse.move(640, 40)
  await expect(card).toHaveCount(0)
})

test('vyhledávání: seznam má při 1280×728 dost místa pro výsledky', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 728 })
  const dialog = await openSearch(page)

  const list = dialog.getByRole('listbox')
  const height = await list.evaluate((el) => el.parentElement?.clientHeight ?? 0)
  expect(height).toBeGreaterThan(280)
})

test('vyhledávání: hover nad neodpovídajícím segmentem ukáže kartu a zvětší ho', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 728 })
  const dialog = await openSearch(page)
  await dialog.getByRole('combobox').fill('Ben a velryby')

  const missedByState = dialog.locator('button[data-state="miss"]').first()
  const title = (await missedByState.getAttribute('aria-label')) ?? ''
  const missed = dialog.locator(`button[data-state][aria-label="${title}"]`)
  const before = (await missed.boundingBox())?.height ?? 0

  await missed.hover({ force: true })

  await expect(missed).toHaveAttribute('data-state', 'peek')
  await expect
    .poll(async () => (await missed.boundingBox())?.height ?? 0)
    .toBeGreaterThan(before)
  await expect(dialog.locator('p.font-extrabold', { hasText: title })).toBeVisible()

  await page.mouse.move(640, 40)
  await expect(dialog.locator('p.font-extrabold')).toHaveCount(0)
})

test('vyhledávání: klik na lupu nechá focus ve vstupním poli', async ({ page }) => {
  await page.goto('/')
  await waitForEagerIslands(page)

  await page.getByRole('button', { name: 'Vyhledávání' }).click()
  const dialog = page.getByRole('dialog', { name: /Vyhledávání/ })
  const input = dialog.getByRole('combobox')
  await input.fill('Svět')

  await input.locator('xpath=following-sibling::span').click()
  await expect(input).toBeFocused()

  await page.keyboard.type(' mlčení')
  await expect(input).toHaveValue('Svět mlčení')
})

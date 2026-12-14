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

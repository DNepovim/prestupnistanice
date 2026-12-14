import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

test('recenze: modal s PDF se otevře a zavře', async ({ page }) => {
  await page.goto('/knihy/svet-mlceni')
  await waitForEagerIslands(page)

  await page.locator('[data-pdf-open]').first().click()
  const dialog = page.locator('dialog[data-pdf-dialog][open]')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading')).toBeVisible()

  await dialog.getByRole('button', { name: 'Zavřít recenzi' }).click()
  await expect(dialog).toBeHidden()
})

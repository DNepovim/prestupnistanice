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

test('recenze: periodikum v popisku, číslo vydání v patičce, ne v těle', async ({
  page,
}) => {
  await page.goto('/knihy/mistr')

  const card = page.getByRole('listitem').filter({ hasText: 'Vít Kremlička' })
  await expect(card.getByText('A2', { exact: true })).toHaveCount(1)
  await expect(card).toContainText('č. 20/2020, s. 31')
  await expect(card.locator('p', { hasText: 'č. 20/2020' })).toHaveCount(1)
  await expect(card.locator('p', { hasText: 'Minirecenze' })).toHaveCount(0)
})

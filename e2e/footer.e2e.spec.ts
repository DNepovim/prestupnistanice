import type { BrowserContext, Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { waitForIsland } from './islands'

const openFooter = async (page: Page, context: BrowserContext) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/o-nakladatelstvi')
  await waitForIsland(page, 'NewsletterForm')
  await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
  })
}

const readClipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText())

test('patička: kopírování IČO do schránky', async ({ page, context }) => {
  await openFooter(page, context)

  await page.getByRole('button', { name: 'Kopírovat IČO' }).click()

  expect(await readClipboard(page)).toBe('04569555')
  await expect(page.getByRole('status').filter({ hasText: 'Zkopírováno' })).toBeAttached()
})

test('patička: adresa se kopíruje na jednom řádku', async ({ page, context }) => {
  await openFooter(page, context)

  await page.getByRole('button', { name: 'Kopírovat Sídlo' }).click()

  expect(await readClipboard(page)).toBe('Slovany 2754/5, 276 01 Mělník')
})

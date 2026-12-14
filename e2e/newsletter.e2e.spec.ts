import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { waitForIsland } from './islands'
import { stubNewsletter } from './mocks'

const openFooterForm = async (page: Page) => {
  await page.goto('/o-nakladatelstvi')
  await waitForIsland(page, 'NewsletterForm')
}

const subscribe = async (page: Page, email: string) => {
  await page.getByLabel('E-mail pro odběr novinek').fill(email)
  await page.getByRole('button', { name: 'Odeslat' }).click()
}

test('newsletter: úspěšné přihlášení', async ({ page }) => {
  await stubNewsletter(page, {
    status: 200,
    body: { ok: true, message: 'Zkontrolujte schránku a potvrďte odběr.' },
  })
  await openFooterForm(page)
  await subscribe(page, 'ctenar@example.test')

  await expect(
    page.getByRole('status').filter({ hasText: 'Zkontrolujte schránku' }),
  ).toBeVisible()
  await expect(page.getByLabel('E-mail pro odběr novinek')).toHaveValue('')
})

test('newsletter: chyba serveru', async ({ page }) => {
  await stubNewsletter(page, {
    status: 502,
    body: { error: 'upstream-error', message: 'Přihlášení se nepodařilo.' },
  })
  await openFooterForm(page)
  await subscribe(page, 'ctenar@example.test')

  await expect(
    page.getByRole('status').filter({ hasText: 'Přihlášení se nepodařilo' }),
  ).toBeVisible()
})

test('newsletter: neplatný e-mail se neodešle', async ({ page }) => {
  await openFooterForm(page)
  await subscribe(page, 'neplatny')

  await expect(
    page.getByRole('status').filter({ hasText: 'platný e-mail' }),
  ).toBeVisible()
})

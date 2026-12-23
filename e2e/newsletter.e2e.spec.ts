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
    page.getByRole('status').filter({ hasText: 'Zadejte platný e-mail.' }),
  ).toBeVisible()
  await expect(page.getByLabel('E-mail pro odběr novinek')).toHaveAttribute(
    'aria-invalid',
    'true',
  )
})

test('newsletter: prázdné pole má vlastní zprávu', async ({ page }) => {
  await openFooterForm(page)
  await page.getByLabel('E-mail pro odběr novinek').press('Enter')

  await expect(
    page.getByRole('status').filter({ hasText: 'Zadejte svůj e-mail.' }),
  ).toBeVisible()
})

test('newsletter: chyba zmizí při psaní platného e-mailu bez odeslání', async ({
  page,
}) => {
  await openFooterForm(page)
  const input = page.getByLabel('E-mail pro odběr novinek')
  await subscribe(page, 'neplatny')
  await expect(input).toHaveAttribute('aria-invalid', 'true')

  await input.fill('ctenar@example.test')

  await expect(input).not.toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#newsletter-status')).toHaveText('')
})

test('newsletter: tlačítko jde kliknout myší po doscrollování na patičku', async ({
  page,
}) => {
  await openFooterForm(page)
  await page.getByLabel('E-mail pro odběr novinek').fill('neplatny')
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight)
  })
  const button = page.getByRole('button', { name: 'Odeslat' })
  await expect(button).toBeInViewport()
  const box = await button.boundingBox()
  if (box === null) {
    throw new Error('Tlačítko Odeslat nemá rozměry')
  }
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await expect
    .poll(() =>
      page.evaluate(
        ([px, py]) =>
          document.elementFromPoint(px ?? 0, py ?? 0)?.closest('button')?.type,
        [x, y],
      ),
    )
    .toBe('submit')
  await page.mouse.click(x, y)

  await expect(
    page.getByRole('status').filter({ hasText: 'Zadejte platný e-mail.' }),
  ).toBeVisible()
})

test('newsletter: chyba prázdného pole zmizí při prvním znaku', async ({ page }) => {
  await openFooterForm(page)
  const input = page.getByLabel('E-mail pro odběr novinek')
  await input.press('Enter')
  await expect(page.locator('#newsletter-status')).toHaveText('Zadejte svůj e-mail.')

  await input.pressSequentially('a')

  await expect(page.locator('#newsletter-status')).toHaveText('')
})

test('newsletter: chyba neplatné adresy zůstává, dokud adresa není platná', async ({
  page,
}) => {
  await openFooterForm(page)
  const input = page.getByLabel('E-mail pro odběr novinek')
  await subscribe(page, 'abc')
  await expect(page.locator('#newsletter-status')).toHaveText('Zadejte platný e-mail.')

  await input.pressSequentially('d')
  await expect(page.locator('#newsletter-status')).toHaveText('Zadejte platný e-mail.')

  await input.fill('abcd@example.test')
  await expect(page.locator('#newsletter-status')).toHaveText('')
})

test('newsletter: během odesílání je tlačítko busy a druhé odeslání nic neodešle', async ({
  page,
}) => {
  const { promise: released, resolve: release } = Promise.withResolvers<boolean>()
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().includes('/api/')) {
      requests.push(request.url())
    }
  })
  await stubNewsletter(
    page,
    {
      status: 200,
      body: { ok: true, message: 'Zkontrolujte schránku a potvrďte odběr.' },
    },
    released,
  )
  await openFooterForm(page)
  await subscribe(page, 'ctenar@example.test')

  const submitButton = page.locator('.newsletter-submit')
  await expect(submitButton).toHaveAttribute('aria-busy', 'true')
  await expect(submitButton).toHaveAttribute('aria-disabled', 'true')
  await expect(submitButton).toHaveJSProperty('disabled', false)
  await expect(page.getByRole('status').filter({ hasText: 'Odesílám…' })).toBeVisible()
  await submitButton.focus()
  await expect(submitButton).toBeFocused()
  await page.keyboard.press('Enter')
  expect(requests).toHaveLength(1)

  release(true)
  await expect(
    page.getByRole('status').filter({ hasText: 'Zkontrolujte schránku' }),
  ).toBeVisible()
  await expect(submitButton).not.toHaveAttribute('aria-busy', 'true')
  await expect(submitButton).not.toHaveAttribute('aria-disabled', 'true')
})

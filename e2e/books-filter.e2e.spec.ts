import { expect, test } from './fixtures'

const NAV = 'nav[aria-label="Kategorie knih"]'

test('knihy: Všechny je aktivní bez podnadpisu a bez lomítka v odkazu', async ({
  page,
}) => {
  await page.goto('/knihy')
  const nav = page.locator(NAV)

  await expect(nav.locator('a[aria-current="page"]')).toContainText('pro všechny')
  await expect(nav.getByRole('link', { name: /pro všechny/ })).toHaveAttribute(
    'href',
    '/knihy',
  )
  await expect(page.locator('[data-swap="label"]')).toBeEmpty()
})

test('knihy: filtr přepne aktivní kategorii a podnadpis', async ({ page }) => {
  await page.goto('/knihy')
  const nav = page.locator(NAV)

  await nav.getByRole('link', { name: /pro filosofy/ }).click()
  await expect(page).toHaveURL(/\/knihy\/pro-filosofy$/)
  await expect(nav.locator('a[aria-current="page"]')).toContainText('pro filosofy')
  await expect(page.locator('[data-swap="label"]')).toHaveText('pro filosofy')

  await nav.getByRole('link', { name: /pro všechny/ }).click()
  await expect(page).toHaveURL(/\/knihy$/)
  await expect(page.locator('[data-swap="label"]')).toBeEmpty()
})

test('knihy: proužky v rejstříku odkazují na detail knihy', async ({ page }) => {
  await page.goto('/knihy/pro-filosofy')
  const strips = page.locator(`${NAV} li:nth-child(3) a[aria-label]`)

  await expect(strips).not.toHaveCount(0)
  const href = await strips.last().getAttribute('href')
  expect(href).toMatch(/^\/knihy\/[^/]+$/)
  await strips.last().click()
  await expect(page).toHaveURL(new RegExp(`${href ?? ''}$`))
})

test('knihy: během načítání je výpis ztlumený a po přepnutí se stav uklidí', async ({
  page,
}) => {
  await page.goto('/knihy')
  const list = page.locator('[data-swap="list"]')

  await page.route('**/knihy/pro-deti', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600))
    await route.continue()
  })
  await page
    .locator(NAV)
    .getByRole('link', { name: /pro děti/ })
    .click()

  await expect(list).toHaveAttribute('aria-busy', 'true')
  await expect(page.locator(`${NAV} a[aria-current="page"]`)).toContainText('pro děti')
  await expect(page).toHaveURL(/\/knihy\/pro-deti$/)
  await expect(page.locator('[data-swap="list"]')).not.toHaveAttribute(
    'aria-busy',
    'true',
  )
})

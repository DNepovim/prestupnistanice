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

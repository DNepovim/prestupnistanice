import type { Locator } from '@playwright/test'

import { expect, test } from './fixtures'

const NAV = 'nav[aria-label="Kategorie knih"]'

const getScale = (locator: Locator) =>
  locator.evaluate((element) => {
    const { scale } = getComputedStyle(element)
    return scale === 'none' ? 1 : Number.parseFloat(scale)
  })

test('knihy: bez vybrané kategorie není nic aktivní a počty nezačínají nulou', async ({
  page,
}) => {
  await page.goto('/knihy')
  const nav = page.locator(NAV)

  await expect(nav.locator('a[aria-current="page"]')).toHaveCount(0)
  await expect(nav.getByRole('link', { name: /pro všechny/ })).toHaveCount(0)
  await expect(nav.getByRole('link', { name: 'všechny knihy' })).toHaveCount(0)
  await expect(nav).not.toContainText(/(^|\D)0\d ks/)
  await expect(page.locator('[data-label-text]')).toHaveText('')
})

test('knihy: filtr přepne aktivní kategorii a nabídne návrat na všechny knihy', async ({
  page,
}) => {
  await page.goto('/knihy')
  const nav = page.locator(NAV)

  await nav.getByRole('link', { name: /pro filosofy/ }).click()
  await expect(page).toHaveURL(/\/knihy\/pro-filosofy$/)
  await expect(nav.locator('a[aria-current="page"]')).toContainText('pro filosofy')
  await expect(page.locator('[data-swap="label"] [data-label-text]')).toHaveText(
    'pro filosofy',
  )

  const all = nav.getByRole('link', { name: 'všechny knihy' })
  await expect(all).toHaveAttribute('href', '/knihy')
  await expect(all).toHaveCSS('text-decoration-line', 'none')
  await all.click()
  await expect(page).toHaveURL(/\/knihy$/)
  await expect(nav.locator('a[aria-current="page"]')).toHaveCount(0)
  await expect(page.locator('[data-label-text]')).toHaveText('')
})

test('knihy: nadpis vrací na /knihy', async ({ page }) => {
  await page.goto('/knihy/pro-deti')

  await page.locator('h1 a').click()
  await expect(page).toHaveURL(/\/knihy$/)
})

test('knihy: proužky v rejstříku odkazují na detail knihy', async ({ page }) => {
  await page.goto('/knihy/pro-filosofy')
  const strips = page.locator(`${NAV} li:nth-child(2) a[aria-label]`)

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

test('knihy: název kategorie se po písmenech vypisuje a maže', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/knihy')
  await page.evaluate(() => {
    const seen: string[] = []
    Object.assign(window, { seenLabels: seen })
    new MutationObserver(() => {
      const text = document.querySelector('[data-label-text]')?.textContent.trim()
      if (text !== undefined && seen.at(-1) !== text) {
        seen.push(text)
      }
    }).observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
    })
  })
  const readSeen = () =>
    page.evaluate(() => {
      const value: unknown = Reflect.get(window, 'seenLabels')
      return Array.isArray(value) ? (value as string[]) : []
    })

  await page
    .locator(NAV)
    .getByRole('link', { name: /pro filosofy/ })
    .click()
  await expect(page.locator('[data-label-text]')).toHaveText('pro filosofy')
  await expect.poll(readSeen).toEqual(expect.arrayContaining(['p', 'pro', 'pro f']))

  await page.locator(NAV).getByRole('link', { name: 'všechny knihy' }).click()
  await expect(page.locator('[data-label-text]')).toHaveText('')
  await expect.poll(readSeen).toEqual(expect.arrayContaining(['pro filosof', 'pro']))
})

test('knihy: hover řádku změní vodicí linku na plnou a prodlouží ji pod název', async ({
  page,
}) => {
  await page.goto('/knihy')
  const row = page.locator(`${NAV} li`).first()
  const leader = row.locator('[data-strike-leader]')
  const under = row.locator('[data-strike-under]')

  await expect(leader).toHaveCSS('opacity', '0')
  await expect.poll(() => getScale(under)).toBeLessThan(1)

  await row.hover()
  await expect(leader).toHaveCSS('opacity', '1')
  await expect.poll(() => getScale(under)).toBe(1)
})

import type { Page } from '@playwright/test'

import { routes } from '@/routes'

import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

const VIEWPORT = '[data-carousel-viewport]'

const getThumb = (page: Page, index: number) =>
  page.locator(`[data-book-thumbs] [data-carousel-step][data-index="${String(index)}"]`)

test('karusel: první slide je vidět hned a embla se po načtení přihlásí', async ({
  page,
  problems,
}) => {
  await page.goto('/')
  await waitForEagerIslands(page)

  const viewport = page.locator(VIEWPORT)
  await expect(viewport).toBeVisible()
  await expect(viewport).toHaveAttribute('data-initialized', '')
  await expect(
    page.locator('[data-carousel-slide]').first().getByRole('heading'),
  ).toBeAttached()
  await expect(getThumb(page, 0)).toHaveAttribute('aria-current', 'true')
  expect(problems).toEqual([])
})

test('karusel: tlačítka listují mezi slidy', async ({ page }) => {
  await page.goto('/')
  await waitForEagerIslands(page)
  await expect(page.locator(VIEWPORT)).toHaveAttribute('data-initialized', '')

  await getThumb(page, 1).click()
  await expect(getThumb(page, 1)).toHaveAttribute('aria-current', 'true')
  await expect(getThumb(page, 0)).not.toHaveAttribute('aria-current')
  await expect(page.locator('[data-carousel-slide].is-snapped')).toHaveAttribute(
    'data-index',
    '1',
  )
})

test('karusel: návrat po navigaci vytvoří jednu funkční instanci', async ({
  page,
  problems,
}) => {
  await page.goto('/')
  await waitForEagerIslands(page)
  await expect(page.locator(VIEWPORT)).toHaveAttribute('data-initialized', '')

  await page.evaluate((href) => {
    document.querySelector<HTMLAnchorElement>(`a[href="${href}"]`)?.click()
  }, routes.books.list())
  await expect(page).toHaveURL(new RegExp(`${routes.books.list()}$`))
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator(VIEWPORT)).toHaveAttribute('data-initialized', '')

  await expect(page.locator('[data-carousel-slide].is-snapped')).toHaveCount(1)
  await getThumb(page, 2).click()
  await expect(getThumb(page, 2)).toHaveAttribute('aria-current', 'true')
  await expect(page.locator('[data-carousel-slide].is-snapped')).toHaveCount(1)
  await expect(page.locator('[data-carousel-slide].is-snapped')).toHaveAttribute(
    'data-index',
    '2',
  )
  expect(problems).toEqual([])
})

for (const width of [320, 360, 390]) {
  test(`karusel: kroky pod slidem jsou na ${String(width)} px v jednom řádku bez přetoku`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    await waitForEagerIslands(page)
    await expect(page.locator(VIEWPORT)).toHaveAttribute('data-initialized', '')

    const steps = page
      .locator('[data-carousel-slide]')
      .first()
      .locator('[data-carousel-step]')
    const boxes = await steps.evaluateAll((elements) =>
      elements.map((element) => {
        const { top, width: boxWidth } = element.getBoundingClientRect()
        return { top: Math.round(top), width: boxWidth }
      }),
    )

    expect(boxes.length).toBeGreaterThan(1)
    expect(new Set(boxes.map((box) => box.top)).size).toBe(1)
    expect(Math.min(...boxes.map((box) => box.width))).toBeGreaterThanOrEqual(24)
    await expect(steps.first()).toHaveAttribute('aria-label', /.+/)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
  })
}

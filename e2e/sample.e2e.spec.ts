import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

const BOOK_URL = '/knihy/lidska-geneze'
const TOTAL_PAGES = 6

const openSample = async (page: Page) => {
  await page.goto(BOOK_URL)
  await waitForEagerIslands(page)
  const zoom = page.getByRole('button', { name: 'Zvětšit', exact: true })
  await zoom.scrollIntoViewIfNeeded()
  await expect(zoom).toBeVisible()
  await page.waitForFunction(
    () =>
      document.querySelector('astro-island[component-url*="BookFlip"]:not([ssr])') !==
      null,
  )
  return zoom
}

test('ukázka: modal se otevře tlačítkem i klikem a zavře Esc, křížkem i pozadím', async ({
  page,
}) => {
  const zoom = await openSample(page)
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })

  await zoom.click()
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Lidská geneze' })).toBeVisible()
  await expect(dialog.getByRole('status')).toContainText('obálka knihy')
  await expect(
    dialog.locator(':not(.sr-only)', { hasText: /^stran[ay] \d/i }),
  ).toHaveCount(0)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(zoom).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')

  await zoom.click()
  await dialog.getByRole('button', { name: 'Zavřít' }).click()
  await expect(dialog).toBeHidden()

  await zoom.click()
  await page.mouse.click(8, 400)
  await expect(dialog).toBeHidden()

  await page
    .getByRole('group', { name: /Ukázka z knihy/ })
    .first()
    .click()
  await expect(dialog).toBeVisible()
})

test('ukázka: listování tlačítky, šipkami, klikem a Home/End, krajní tlačítka se skrývají', async ({
  page,
}) => {
  await openSample(page)
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  await page.getByRole('button', { name: 'Zvětšit', exact: true }).click()
  const status = dialog.getByRole('status')
  const previous = dialog.locator('[data-step=prev]')
  const next = dialog.locator('[data-step=next]')

  await expect(status).toContainText('obálka knihy')
  await expect(previous).toBeHidden()
  await expect(next).toBeVisible()

  await next.click()
  await expect(status).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)
  await expect(previous).toBeVisible()

  await page.keyboard.press('ArrowRight')
  await expect(status).toContainText(`strany 2–3 z ${String(TOTAL_PAGES)}`)
  await page.keyboard.press('ArrowLeft')
  await expect(status).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)

  const pageBox = await dialog.getByRole('group').boundingBox()
  expect(pageBox).not.toBeNull()
  const { x = 0, y = 0, width = 0, height = 0 } = pageBox ?? {}
  await page.mouse.click(x + width * 0.75, y + height / 2)
  await expect(status).toContainText(`strany 2–3 z ${String(TOTAL_PAGES)}`)
  await page.mouse.click(x + width * 0.25, y + height / 2)
  await expect(status).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)

  await page.keyboard.press('End')
  await expect(next).toBeHidden()
  await expect(status).toContainText(`strana 6 z ${String(TOTAL_PAGES)}`)
  await expect(previous).toBeVisible()

  await page.keyboard.press('Home')
  await expect(previous).toBeHidden()
  await expect(status).toContainText('obálka knihy')
})

test('ukázka: tažení kopíruje gesto a list se dokončí nebo vrátí', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openSample(page)
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  await page.getByRole('button', { name: 'Zvětšit', exact: true }).click()
  const status = dialog.getByRole('status')
  const box = await dialog.getByRole('group').boundingBox()
  const { x = 0, y = 0, width = 0, height = 0 } = box ?? {}
  const rightEdge = x + width - 20
  const middleY = y + height / 2

  await page.mouse.move(rightEdge, middleY)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.6, middleY, { steps: 6 })
  await expect(dialog.locator('[data-sample-leaf]')).toBeVisible()
  await page.mouse.move(rightEdge - 40, middleY, { steps: 4 })
  await page.mouse.up()
  await expect(dialog.locator('[data-sample-leaf]')).toHaveCount(0)
  await expect(status).toContainText('obálka knihy')

  await page.mouse.move(rightEdge, middleY)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.55, middleY, { steps: 6 })
  await page.mouse.move(x + width * 0.2, middleY, { steps: 6 })
  await page.mouse.up()
  await expect(status).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)
})

test('ukázka: v jednostránkovém režimu list sleduje tah a dokončí nebo vrátí', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openSample(page)
  await page.getByRole('button', { name: 'Zvětšit', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  const status = dialog.getByRole('status')
  const box = await dialog.getByRole('group').boundingBox()
  const { x = 0, y = 0, width = 0, height = 0 } = box ?? {}
  const startX = x + width - 20
  const middleY = y + height / 2

  await page.mouse.move(startX, middleY)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.5, middleY, { steps: 6 })
  await expect(dialog.locator('[data-sample-leaf]')).toBeVisible()
  await page.mouse.move(startX - 30, middleY, { steps: 4 })
  await page.mouse.up()
  await expect(dialog.locator('[data-sample-leaf]')).toHaveCount(0)
  await expect(status).toContainText('obálka knihy')

  await page.mouse.move(startX, middleY)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.5, middleY, { steps: 6 })
  await page.mouse.move(x + 10, middleY, { steps: 6 })
  await page.mouse.up()
  await expect(status).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)
})

test('ukázka: lupa je vypnutá a zapíná se tlačítkem jen v modalu', async ({ page }) => {
  await openSample(page)
  await expect(page.getByRole('button', { name: 'Lupa' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Zvětšit', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  const loupe = dialog.getByRole('button', { name: 'Lupa' })
  await expect(loupe).toHaveAttribute('aria-pressed', 'false')

  const box = await dialog.getByRole('group').boundingBox()
  const { x = 0, y = 0, width = 0, height = 0 } = box ?? {}
  await page.mouse.move(x + width * 0.75, y + height / 2)
  await page.mouse.move(x + width * 0.76, y + height / 2)
  await expect(dialog.locator('.rounded-full.border-4')).toHaveCount(0)

  await loupe.click()
  await expect(loupe).toHaveAttribute('aria-pressed', 'true')
  await page.mouse.move(x + width * 0.75, y + height / 2)
  await page.mouse.move(x + width * 0.76, y + height / 2)
  await expect(dialog.locator('.rounded-full.border-4')).toHaveCount(1)
})

test('ukázka: pod ukázkou na stránce není text s počtem stran a listuje se i tam', async ({
  page,
}) => {
  await openSample(page)
  const group = page.getByRole('group', { name: /Ukázka z knihy/ })
  const inlineStatus = page.locator('p[role=status].sr-only')

  await expect(
    page.locator(':not(.sr-only)', { hasText: /^stran[ay] \d+(–\d+)? z \d+$/i }),
  ).toHaveCount(0)
  await expect(group.first()).toBeVisible()
  await page.getByRole('button', { name: /další/ }).first().click()
  await expect(inlineStatus).toContainText(`strana 1 z ${String(TOTAL_PAGES)}`)
})

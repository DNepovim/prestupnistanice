import type { Locator, Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

const BOOK_URL = '/knihy/lidska-geneze'
const TOTAL_PAGES = 6
const COVER_STATUS = 'obálka knihy'
const MOBILE_VIEWPORT = { width: 390, height: 844 }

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
  await expect(page.locator('.stf__parent')).toBeVisible()
  return zoom
}

const openModal = async (page: Page) => {
  const zoom = await openSample(page)
  await zoom.click()
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  await expect(dialog.locator('.stf__parent')).toBeVisible()
  return dialog
}

const getLastPage = (dialog: Locator) => dialog.locator('.stf__item:visible').last()

const getBox = async (locator: Locator) => {
  await expect(locator).toBeVisible()
  const box = await locator.boundingBox()
  expect(box).not.toBeNull()
  const { x = 0, y = 0, width = 0, height = 0 } = box ?? {}
  return { x, y, width, height }
}

test('ukázka: modal se otevře tlačítkem i klikem a zavře Esc, křížkem i pozadím', async ({
  page,
}) => {
  const zoom = await openSample(page)
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })

  await zoom.click()
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Lidská geneze' })).toBeVisible()
  await expect(dialog.getByText('Vilém Flusser')).toBeVisible()
  await expect(dialog.getByText('2023')).toBeVisible()
  await expect(dialog.getByRole('status')).toContainText(/obálka|stran[ay]/)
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

  await page.locator('.stf__parent').first().click()
  await expect(dialog).toBeVisible()
})

test('ukázka: kniha je zavřená, po doscrollování se otevře a po zavření modalu drží stranu', async ({
  page,
}) => {
  await page.goto(BOOK_URL)
  await waitForEagerIslands(page)
  const inlineStatus = page.locator('p[role=status].sr-only')
  await expect(inlineStatus).toHaveText(COVER_STATUS)

  await page
    .getByRole('button', { name: 'Zvětšit', exact: true })
    .scrollIntoViewIfNeeded()
  await expect(inlineStatus).toHaveText(`strana 1 z ${String(TOTAL_PAGES)}`)
})

test('ukázka: listování tlačítky, šipkami a Home/End, krajní tlačítka se skrývají', async ({
  page,
}) => {
  const dialog = await openModal(page)
  const status = dialog.getByRole('status')
  const previous = dialog.locator('[data-step=prev]')
  const next = dialog.locator('[data-step=next]')

  await page.keyboard.press('Home')
  await expect(status).toHaveText(COVER_STATUS)
  await expect(previous).toBeHidden()
  await expect(next).toBeVisible()

  await next.click()
  await expect(status).toHaveText(`strana 1 z ${String(TOTAL_PAGES)}`)
  await expect(previous).toBeVisible()

  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText(`strany 2–3 z ${String(TOTAL_PAGES)}`)
  await page.keyboard.press('ArrowLeft')
  await expect(status).toHaveText(`strana 1 z ${String(TOTAL_PAGES)}`)

  await page.keyboard.press('End')
  await expect(status).toHaveText(`strana 6 z ${String(TOTAL_PAGES)}`)
  await expect(next).toBeHidden()
  await expect(previous).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText(`strana 6 z ${String(TOTAL_PAGES)}`)

  await previous.click()
  await expect(status).toHaveText(`strany 4–5 z ${String(TOTAL_PAGES)}`)
  await expect(next).toBeVisible()
})

const countSheets = (dialog: Locator) =>
  dialog.evaluate((element) => {
    const transforms = [
      ...element.querySelectorAll<HTMLElement>('.stf__wrapper > div[aria-hidden] > span'),
    ].map((sheet) => sheet.style.transform)
    const offsets = transforms.flatMap((transform) => {
      const match = /translate\((-?\d+)px/.exec(transform)
      return match?.[1] ? [Number(match[1])] : []
    })
    return {
      left: offsets.filter((offset) => offset < 0).length,
      right: offsets.filter((offset) => offset > 0).length,
    }
  })

const getBookShift = (dialog: Locator) =>
  dialog.evaluate((element) => {
    const wrapper = element.querySelector('.stf__wrapper')
    return wrapper ? window.getComputedStyle(wrapper).transform : 'missing'
  })

test('ukázka: po stranách listu vyčuhují listy podle polohy v knize', async ({
  page,
}) => {
  const dialog = await openModal(page)
  const status = dialog.getByRole('status')

  await page.keyboard.press('Home')
  await expect(status).toHaveText(COVER_STATUS)
  await expect.poll(() => countSheets(dialog)).toEqual({ left: 0, right: 6 })
  expect(await getBookShift(dialog)).toBe('none')

  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText(`strany 2–3 z ${String(TOTAL_PAGES)}`)
  const middle = await countSheets(dialog)
  expect(middle.left).toBeGreaterThan(0)
  expect(middle.right).toBeGreaterThan(0)

  await page.keyboard.press('End')
  await expect.poll(() => countSheets(dialog)).toEqual({ left: 6, right: 0 })
  expect(await getBookShift(dialog)).toBe('none')
})

test('ukázka: klik na stránku v modalu ji otočí', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const dialog = await openModal(page)
  const status = dialog.getByRole('status')

  await page.keyboard.press('Home')
  await expect(status).toHaveText(COVER_STATUS)
  const { x, y, width, height } = await getBox(getLastPage(dialog))
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.waitForTimeout(150)
  await page.mouse.down()
  await page.mouse.up()
  await expect(status).toHaveText(`strana 1 z ${String(TOTAL_PAGES)}`, { timeout: 5000 })
})

test('ukázka: tažením za roh se list otočí podle gesta nebo vrátí', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const dialog = await openModal(page)
  const status = dialog.getByRole('status')
  await page.keyboard.press('Home')
  await expect(status).toHaveText(COVER_STATUS)
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText(`strana 1 z ${String(TOTAL_PAGES)}`, { timeout: 5000 })
  const { x, y, width, height } = await getBox(getLastPage(dialog))
  const cornerX = x + width - 12
  const cornerY = y + height - 12

  await page.mouse.move(cornerX, cornerY)
  await page.waitForTimeout(150)
  await page.mouse.down()
  await page.mouse.move(cornerX - 60, cornerY - 20, { steps: 6 })
  await page.mouse.up()
  await expect(status).toHaveText(`strana 1 z ${String(TOTAL_PAGES)}`, { timeout: 5000 })

  await page.mouse.move(cornerX, cornerY)
  await page.waitForTimeout(150)
  await page.mouse.down()
  await page.mouse.move(x + width / 2 - 200, cornerY - 40, { steps: 8 })
  await page.mouse.up()
  await expect(status).toHaveText(`strany 2–3 z ${String(TOTAL_PAGES)}`, {
    timeout: 5000,
  })
})

test('ukázka: na úzkém okně je jedna strana a lze tahem listovat', async ({ page }) => {
  await page.setViewportSize(MOBILE_VIEWPORT)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const dialog = await openModal(page)
  const status = dialog.getByRole('status')

  await page.keyboard.press('Home')
  await expect(status).toHaveText(COVER_STATUS)
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText('prázdná strana', { timeout: 5000 })
  await page.keyboard.press('ArrowRight')
  await expect(status).toHaveText(/stran[ay]/, { timeout: 5000 })
  const { x, y, width, height } = await getBox(getLastPage(dialog))
  const cornerX = x + width - 12
  const cornerY = y + height - 12
  const before = await status.textContent()

  await page.mouse.move(cornerX, cornerY)
  await page.waitForTimeout(150)
  await page.mouse.down()
  await page.mouse.move(x - 20, cornerY - 40, { steps: 8 })
  await page.mouse.up()
  await expect(status).not.toHaveText(before ?? '', { timeout: 5000 })
})

test('ukázka: lupa je vypnutá a zapíná se tlačítkem jen v modalu', async ({ page }) => {
  const zoom = await openSample(page)
  await expect(page.getByRole('button', { name: 'Lupa' })).toHaveCount(0)
  await zoom.click()
  const dialog = page.getByRole('dialog', { name: /Ukázka z knihy/ })
  const loupe = dialog.getByRole('button', { name: 'Lupa' })
  await expect(loupe).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('status')).toContainText(/stran[ay]/)

  const { x, y, width, height } = await getBox(dialog.getByRole('group'))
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
  const inlineStatus = page.locator('p[role=status].sr-only')

  await expect(
    page.locator(':not(.sr-only)', { hasText: /^stran[ay] \d+(–\d+)? z \d+$/i }),
  ).toHaveCount(0)
  await page.getByRole('button', { name: /další/ }).first().click()
  await expect(inlineStatus).toHaveText(`strany 2–3 z ${String(TOTAL_PAGES)}`)
})

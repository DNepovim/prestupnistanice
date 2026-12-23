import { expect, test } from './fixtures'
import { waitForIsland } from './islands'
import { ORDERED_BOOK } from './mocks'

test('detail uvolněné knihy: vložení do košíku', async ({ page }) => {
  await page.goto(`/knihy/${ORDERED_BOOK.slug}`)
  await waitForIsland(page, 'BookBuy')

  const addButton = page.getByRole('button', {
    name: `Přidat do košíku: ${ORDERED_BOOK.title}`,
  })
  await addButton.click()

  await expect(
    page.getByRole('button', {
      name: new RegExp(`1 kniha v košíku.*${ORDERED_BOOK.title}`),
    }),
  ).toBeVisible()
  expect(await page.evaluate(() => window.localStorage.getItem('cart:v1'))).toBe(
    JSON.stringify([{ slug: ORDERED_BOOK.slug, count: 1 }]),
  )

  await page.goto('/kosik')
  await expect(page.getByRole('heading', { name: ORDERED_BOOK.title })).toBeVisible()
})

test('plovoucí košík: každé přidání téže knihy pustí vlastní miniaturu', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(`/knihy/${ORDERED_BOOK.slug}`)
  await waitForIsland(page, 'BookBuy')
  await page.addStyleTag({
    content: '.animate-cart-fall { animation-duration: 20s !important }',
  })

  const addButton = page.getByRole('button', {
    name: `Přidat do košíku: ${ORDERED_BOOK.title}`,
  })
  await addButton.click()
  await expect(page.locator('.animate-cart-fall')).toHaveCount(1)
  await page
    .getByRole('button', {
      name: new RegExp(`přidat další: ${ORDERED_BOOK.title}`),
    })
    .click()
  await expect(page.locator('.animate-cart-fall')).toHaveCount(2)
})

test('plovoucí košík: hover rozbalí panel jedním plynulým pohybem', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(`/knihy/${ORDERED_BOOK.slug}`)
  await waitForIsland(page, 'BookBuy')
  await page
    .getByRole('button', { name: `Přidat do košíku: ${ORDERED_BOOK.title}` })
    .click()

  const panel = page
    .getByRole('complementary', { name: 'Košík' })
    .locator('.print-button')
    .first()
  await expect(panel).toBeVisible()
  await page.mouse.move(0, 0)
  await page.waitForTimeout(500)

  const emptyButton = page.getByRole('button', { name: 'Vyprázdnit košík' })
  const readHeights = () =>
    panel.evaluate(
      (element) =>
        new Promise<number[]>((resolve) => {
          const samples: number[] = []
          const sample = () => {
            samples.push(element.getBoundingClientRect().height)
            if (samples.length < 70) {
              requestAnimationFrame(sample)
            } else {
              resolve(samples)
            }
          }
          sample()
        }),
    )

  const box = await panel.boundingBox()
  const pending = readHeights()
  await page.mouse.move((box?.x ?? 0) + 20, (box?.y ?? 0) + 20)
  const heights = await pending

  await expect(emptyButton).toBeVisible()
  const target = heights.at(-1) ?? 0
  const moving = heights.filter((height) => height > (heights[0] ?? 0) && height < target)
  expect(target).toBeGreaterThan(200)
  expect(moving.length).toBeGreaterThan(5)
  heights.slice(1).forEach((height, index) => {
    expect(height).toBeGreaterThanOrEqual((heights[index] ?? 0) - 0.5)
  })
  const firstMoving = heights.findIndex((height) => height > (heights[0] ?? 0) + 1)
  const settled = heights.findIndex((height) => height >= target - 1)
  const stalls = heights
    .slice(firstMoving, settled)
    .filter((height, index, array) => index > 0 && height === array[index - 1])
  expect(stalls).toHaveLength(0)
  const buttonBottom = (await emptyButton.boundingBox())?.y ?? 0
  const panelBox = await panel.boundingBox()
  expect(buttonBottom).toBeGreaterThanOrEqual(panelBox?.y ?? 0)
})

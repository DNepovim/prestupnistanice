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

import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

const SMOKE_PAGES = [
  { url: '/', heading: /./ },
  { url: '/knihy', heading: /./ },
  { url: '/autori', heading: /./ },
  { url: '/udalosti', heading: /./ },
  { url: '/o-nakladatelstvi', heading: /./ },
] as const

SMOKE_PAGES.forEach(({ url, heading }) => {
  test(`smoke ${url}`, async ({ page, problems }) => {
    const response = await page.goto(url)
    await waitForEagerIslands(page)

    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 }).first()).toHaveText(heading)
    await expect(page.getByRole('main')).toBeVisible()
    expect(problems).toEqual([])
  })
})

test('smoke neexistující stránka vrací 404', async ({ page, problems }) => {
  const response = await page.goto('/neexistuje')
  await waitForEagerIslands(page)

  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(problems.filter((problem) => !problem.includes('404'))).toEqual([])
})

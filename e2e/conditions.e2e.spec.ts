import { expect, test } from './fixtures'
import { waitForEagerIslands } from './islands'

const CONDITIONS_URL = '/podminky'
const DOCUMENTS = [
  'Všeobecné obchodní podmínky',
  'Vzorový formulář pro odstoupení od smlouvy',
  'Reklamační řád',
  'Zásady ochrany osobních údajů',
  'Řešení sporů (ČOI)',
]

test('podmínky: rozcestník obsahuje všechny dokumenty ve správném pořadí', async ({
  page,
  problems,
}) => {
  const response = await page.goto(CONDITIONS_URL)
  await waitForEagerIslands(page)

  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Podmínky')
  const links = page.getByRole('main').getByRole('listitem').getByRole('link')
  await expect(links).toHaveCount(DOCUMENTS.length)
  await Promise.all(
    DOCUMENTS.map((name, index) => expect(links.nth(index)).toContainText(name)),
  )
  const external = links.last()
  await expect(external).toHaveAttribute('target', '_blank')
  await expect(external).toHaveAttribute('rel', /noopener/)
  expect(problems).toEqual([])
})

test('podmínky: patička má jediný odkaz na rozcestník', async ({ page }) => {
  await page.goto('/')
  await waitForEagerIslands(page)

  const nav = page.getByRole('contentinfo').getByRole('navigation', { name: 'Podmínky' })
  const links = nav.getByRole('link')
  await expect(links).toHaveCount(1)
  await expect(links.first()).toHaveAttribute('href', CONDITIONS_URL)
})

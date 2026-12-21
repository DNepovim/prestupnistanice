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

test('podmínky: patička nese odkaz jako poslední položku bloku Obsah', async ({
  page,
}) => {
  await page.goto('/')
  await waitForEagerIslands(page)

  const footer = page.getByRole('contentinfo')
  const links = footer.getByRole('navigation', { name: 'Obsah webu' }).getByRole('link')
  await expect(links.last()).toHaveText('Podmínky')
  await expect(links.last()).toHaveAttribute('href', CONDITIONS_URL)
  await expect(footer.getByRole('heading', { name: 'Podmínky' })).toHaveCount(0)
  await expect(footer.getByRole('navigation', { name: 'Podmínky' })).toHaveCount(0)
})

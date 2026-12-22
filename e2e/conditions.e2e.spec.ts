import { readFileSync } from 'node:fs'
import { join } from 'node:path'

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

const LEGAL_PAGES = [
  { path: '/podminky/obchodni-podminky', title: 'Všeobecné obchodní podmínky' },
  {
    path: '/podminky/odstoupeni-od-smlouvy',
    title: 'Vzorový formulář pro odstoupení od smlouvy',
  },
  { path: '/podminky/ochrana-osobnich-udaju', title: 'Zásady ochrany osobních údajů' },
]

LEGAL_PAGES.forEach(({ path }) => {
  test(`podmínky: ${path} má odkaz Podmínky zpět na rozcestník`, async ({ page }) => {
    const response = await page.goto(path)
    await waitForEagerIslands(page)

    expect(response?.status()).toBe(200)
    const back = page
      .getByRole('navigation', { name: 'Zpět na podmínky' })
      .getByRole('link')
    await expect(back).toHaveText('Podmínky')
    await expect(back).toHaveAttribute('href', CONDITIONS_URL)
  })
})

test('podmínky: rozcestník nemá odkaz zpět', async ({ page }) => {
  await page.goto(CONDITIONS_URL)
  await expect(page.getByRole('navigation', { name: 'Zpět na podmínky' })).toHaveCount(0)
})

test('podmínky: staré cesty dokumentů jsou ve vercel.json přesměrované bez řetězení', () => {
  const { redirects } = JSON.parse(
    readFileSync(join(import.meta.dirname, '..', 'vercel.json'), 'utf8'),
  ) as { redirects: { source: string; destination: string; has?: unknown }[] }
  LEGAL_PAGES.forEach(({ path }) => {
    const oldPath = path.replace('/podminky', '')
    const plain = redirects.find(
      (redirect) => redirect.source === oldPath && !redirect.has,
    )
    expect(plain?.destination).toBe(path)
    const legacyHost = redirects.filter(
      (redirect) => redirect.source === oldPath && redirect.has,
    )
    expect(legacyHost).toHaveLength(2)
    legacyHost.forEach((redirect) => {
      expect(redirect.destination).toBe(`https://knihyps.cz${path}`)
    })
  })
})

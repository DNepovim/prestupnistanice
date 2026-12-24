import { readFileSync } from 'node:fs'

import { expect, test } from './fixtures'

const SOURCE_TEXT = readFileSync(
  'src/content/translations/corentin-tout-sur-votre-auteur-prefere.txt',
  'utf-8',
)

const PDF_URL = 'https://www.ecoledesloisirs.fr/sites/default/files/auteurs_pdf/12883.pdf'

test('autor: překlad brožury se otevře, text se shoduje se zdrojem, Esc vrátí fokus', async ({
  page,
}) => {
  await page.goto('/autori/philippe-corentin')

  const opener = page.getByRole('button', { name: 'Překlad této brožury' })
  const original = page.getByRole('link', { name: /Původní brožura/ })
  await expect(original).toHaveAttribute('href', PDF_URL)
  await expect(original).toHaveAttribute('target', '_blank')
  await expect(original).toHaveAttribute('rel', 'noopener')
  await expect(
    page.getByText(
      "Philippe Corentin – Tout sur votre auteur préféré, l'école des loisirs, 2012 (PDF)",
    ),
  ).toBeVisible()
  const openerBox = await opener.boundingBox()
  const originalBox = await original.boundingBox()
  expect(openerBox?.y).toBeLessThan(originalBox?.y ?? 0)

  await opener.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', {
    name: 'Philippe Corentin – Tout sur votre auteur préféré (český překlad)',
  })
  await expect(dialog).toBeVisible()
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')

  const paragraphs = await dialog
    .locator('[data-brochure-text] p')
    .evaluateAll((nodes) => nodes.map((node) => node.textContent))
  expect(paragraphs.join('\n\n')).toBe(SOURCE_TEXT)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()

  await opener.press('Space')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Zavřít překlad' }).click()
  await expect(dialog).toBeHidden()
  await expect(opener).toBeFocused()

  await opener.click()
  await page.mouse.click(2, 2)
  await expect(dialog).toBeHidden()
})

test('autor: odkazy na překlad brožury jsou jen u Philippa Corentina', async ({
  page,
}) => {
  await page.goto('/autori')
  await expect(page.getByText('Překlad této brožury')).toHaveCount(0)
})

test('autor: překlad brožury na mobilu nepřetéká', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/autori/philippe-corentin')
  await page.getByRole('button', { name: 'Překlad této brožury' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflows).toBe(false)
  const box = await dialog.boundingBox()
  expect(box?.width).toBeLessThanOrEqual(390)
})

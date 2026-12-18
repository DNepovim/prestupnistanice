import type { Page } from '@playwright/test'
import { z } from 'astro/zod'

import { expect, test } from './fixtures'

const graphSchema = z.object({
  '@context': z.literal('https://schema.org'),
  '@graph': z.array(z.record(z.string(), z.unknown())),
})

const readGraph = async (page: Page, url: string) => {
  await page.goto(url)
  const blocks = page.locator('script[type="application/ld+json"]')
  await expect(blocks).toHaveCount(1)
  const raw = (await blocks.textContent()) ?? ''
  expect(raw).not.toContain('<')
  expect(raw).not.toMatch(/[\u2028\u2029]/)
  return graphSchema.parse(JSON.parse(raw))['@graph']
}

const findNode = (graph: Record<string, unknown>[], type: string) => {
  const node = graph.find((item) => item['@type'] === type)
  expect(node, `uzel ${type}`).toBeDefined()
  return node
}

const hasNoBlankValues = (value: unknown): boolean => {
  if (value === null || value === '') {
    return false
  }
  if (Array.isArray(value)) {
    return value.every(hasNoBlankValues)
  }
  return typeof value === 'object' ? Object.values(value).every(hasNoBlankValues) : true
}

test('strukturovaná data: homepage nese organizaci a web bez SearchAction', async ({
  page,
}) => {
  const graph = await readGraph(page, '/')

  expect(findNode(graph, 'Organization')).toMatchObject({
    '@id': expect.stringMatching(/\/#organization$/),
    name: 'Přestupní stanice',
    address: {
      streetAddress: 'Slovany 2754/5',
      addressLocality: 'Mělník',
      postalCode: '276 01',
    },
    identifier: { value: '04569555' },
    logo: { url: expect.stringMatching(/\.svg$/) as unknown },
    sameAs: [expect.stringContaining('facebook.com') as unknown],
  })
  const website = findNode(graph, 'WebSite')
  expect(website).toBeDefined()
  expect(website).not.toHaveProperty('potentialAction')
  expect(hasNoBlankValues(graph)).toBe(true)
})

test('strukturovaná data: kniha má Book, nabídku a drobečky', async ({ page }) => {
  const graph = await readGraph(page, '/knihy/lidska-geneze')

  expect(findNode(graph, 'Book')).toMatchObject({
    name: 'Lidská geneze',
    inLanguage: 'cs',
    isbn: expect.any(String),
    publisher: { '@id': expect.stringMatching(/\/#organization$/) as unknown },
    author: [{ name: 'Vilém Flusser' }],
    translator: [{ name: 'Petr Babka' }],
    offers: {
      '@type': 'Offer',
      priceCurrency: 'CZK',
      price: expect.any(Number) as unknown,
    },
  })
  expect(findNode(graph, 'BreadcrumbList')).toMatchObject({
    itemListElement: [
      { position: 1, item: expect.stringMatching(/\/$/) as unknown },
      { position: 2, item: expect.stringMatching(/\/knihy$/) as unknown },
      { position: 3, item: expect.stringMatching(/\/knihy\/lidska-geneze$/) as unknown },
    ],
  })
  expect(hasNoBlankValues(graph)).toBe(true)
})

test('strukturovaná data: autor má Person s daty narození a úmrtí', async ({ page }) => {
  const graph = await readGraph(page, '/autori/vilem-flusser')

  expect(findNode(graph, 'Person')).toMatchObject({
    name: 'Vilém Flusser',
    birthDate: '1920-12-04',
    deathDate: '1991-11-26',
    image: expect.stringMatching(/^https?:\/\//),
  })
  expect(hasNoBlankValues(graph)).toBe(true)
})

test('strukturovaná data: událost má Event s časovou zónou a místem', async ({
  page,
}) => {
  const graph = await readGraph(page, '/udalosti/uvedeni-knihy-lidska-geneze')
  const event = findNode(graph, 'Event')

  expect(event).toMatchObject({
    name: 'Uvedení knihy Lidská geneze',
    startDate: '2024-03-07T17:30:00+01:00',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: 'Želví doupě' },
  })
  expect(event).not.toHaveProperty('eventStatus')
  expect(hasNoBlankValues(graph)).toBe(true)
})

test('strukturovaná data: noindex stránka je nemá', async ({ page }) => {
  await page.goto('/kosik')

  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0)
})

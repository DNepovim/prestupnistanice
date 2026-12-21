import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

import { DIST, getBuiltUrls } from './pages'

const MAX_TITLE_LENGTH = 70
const MIN_DESCRIPTION_LENGTH = 70
const MAX_DESCRIPTION_LENGTH = 160
const MAX_BRANDED = MAX_TITLE_LENGTH - ' | Přestupní stanice'.length
const NOT_FOUND_URL = '/404'
const EXCLUDED_FROM_SITEMAP = [
  '/interni',
  '/objednavka',
  '/dekujeme',
  '/kosik',
  '/newsletter/potvrzeno',
]

const decodeEntities = (value: string) =>
  value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')

const readFile = (path: string) => readFileSync(join(DIST, path), 'utf8')

const readHtml = (url: string) =>
  readFileSync(join(DIST, url === '/' ? '' : url, 'index.html'), 'utf8')

const matchValue = (html: string, pattern: RegExp) => {
  const value = pattern.exec(html)?.[1]
  return value === undefined ? undefined : decodeEntities(value)
}

const getMeta = (html: string, url: string) => ({
  url,
  title: matchValue(html, /<title>([^<]*)<\/title>/),
  description: matchValue(html, /<meta name="description" content="([^"]*)"/),
  canonical: matchValue(html, /<link rel="canonical" href="([^"]*)"/),
  isNoindex: html.includes('<meta name="robots" content="noindex'),
})

const pages = getBuiltUrls().map((url) => getMeta(readHtml(url), url))
const indexablePages = pages.filter(
  ({ url, isNoindex }) => !isNoindex && url !== NOT_FOUND_URL,
)

const findDuplicates = (values: string[]) =>
  values.filter((value, index) => values.indexOf(value) !== index)

const sitemapPaths = [...readFile('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  ([, loc]) => new URL(loc ?? '').pathname,
)

const getHreflangs = (html: string) =>
  [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(
    ([, lang, href]) => `${lang ?? ''} ${href ?? ''}`,
  )

test('seo: každá indexovatelná stránka má jedinečný titulek do limitu', () => {
  const titles = indexablePages.map(({ title }) => title ?? '')
  expect(titles.filter((title) => title === '')).toEqual([])
  expect(findDuplicates(titles)).toEqual([])
  expect(titles.filter((title) => title.length > MAX_TITLE_LENGTH)).toEqual([])
})

test('seo: každá indexovatelná stránka má jedinečný popisek 70 až 160 znaků', () => {
  const descriptions = indexablePages.map(({ description }) => description ?? '')
  expect(descriptions.filter((text) => text === '')).toEqual([])
  expect(findDuplicates(descriptions)).toEqual([])
  expect(
    descriptions.filter(
      ({ length }) => length < MIN_DESCRIPTION_LENGTH || length > MAX_DESCRIPTION_LENGTH,
    ),
  ).toEqual([])
})

test('seo: titulky knih a autorů mají podobu z akceptačních kritérií', () => {
  const bookTitles = indexablePages
    .filter(({ url }) => /^\/knihy\/[^/]+$/.test(url) && !url.includes('/pro-'))
    .map(({ title }) => title ?? '')
  const authorTitles = indexablePages
    .filter(({ url }) => /^\/autori\/[^/]+$/.test(url))
    .map(({ title }) => title ?? '')
  expect(bookTitles.length).toBeGreaterThan(0)
  expect(bookTitles.filter((title) => !/\s–\s/.test(title))).toEqual([])
  expect(
    bookTitles.filter(
      (title) => !title.endsWith(' | Přestupní stanice') && title.length <= MAX_BRANDED,
    ),
  ).toEqual([])
  expect(authorTitles.filter((title) => !title.endsWith(' | Přestupní stanice'))).toEqual(
    [],
  )
})

test('seo: canonical je absolutní, bez koncového lomítka a shodný s adresou', () => {
  const origin = new URL(pages.find(({ url }) => url === '/')?.canonical ?? '').origin
  const mismatches = indexablePages.filter(
    ({ url, canonical }) => canonical !== `${origin}${url === '/' ? '/' : url}`,
  )
  expect(mismatches.map(({ url, canonical }) => `${url} ${canonical ?? ''}`)).toEqual([])
  expect(
    indexablePages.filter(
      ({ url, canonical }) => url !== '/' && (canonical ?? '').endsWith('/'),
    ),
  ).toEqual([])
})

test('seo: /english a /nemecky mají vzájemné hreflang včetně x-default', () => {
  const origin = new URL(pages.find(({ url }) => url === '/')?.canonical ?? '').origin
  const expected = [
    `cs ${origin}/o-nakladatelstvi`,
    `en ${origin}/english`,
    `de ${origin}/nemecky`,
    `x-default ${origin}/o-nakladatelstvi`,
  ]
  expect(getHreflangs(readHtml('/english'))).toEqual(expected)
  expect(getHreflangs(readHtml('/nemecky'))).toEqual(expected)
  expect(getHreflangs(readHtml('/o-nakladatelstvi'))).toEqual(expected)
})

test('seo: sitemapa je bez duplicit a bez neveřejných stránek', () => {
  expect(findDuplicates(sitemapPaths)).toEqual([])
  expect(
    sitemapPaths.filter((path) =>
      EXCLUDED_FROM_SITEMAP.some(
        (excluded) => path === excluded || path.startsWith(`${excluded}/`),
      ),
    ),
  ).toEqual([])
  expect(sitemapPaths.filter((path) => path !== '/' && path.endsWith('/'))).toEqual([])
  const missing = indexablePages
    .map(({ url }) => url)
    .filter((url) => !sitemapPaths.includes(url))
  expect(missing).toEqual([])
  expect(readFile('sitemap-index.xml').match(/<sitemap>/g)).toHaveLength(1)
})

test('seo: robots.txt odkazuje na sitemapu, nebo na stagingu zakazuje vše', () => {
  const robots = readFile('robots.txt')
  const origin = new URL(pages.find(({ url }) => url === '/')?.canonical ?? '').origin
  const isStaging = robots.includes('Disallow: /\n') && !robots.includes('Sitemap:')
  if (isStaging) {
    expect(robots).toContain('User-agent: *')
    return
  }
  expect(robots).toContain(`Sitemap: ${origin}/sitemap-index.xml`)
  const defaultGroup = robots
    .split('\n\n')
    .find((group) => group.includes('User-agent: *'))
  expect(defaultGroup).not.toMatch(/^Disallow: \/$/m)
})

test('seo: verifikační meta tagy se vykreslí jen při zadaném kódu', () => {
  const home = readHtml('/')
  const tags = [
    ['GOOGLE_SITE_VERIFICATION', 'google-site-verification'],
    ['BING_SITE_VERIFICATION', 'msvalidate.01'],
    ['SEZNAM_SITE_VERIFICATION', 'seznam-wmt'],
  ] as const
  tags.forEach(([variable, name]) => {
    const code = process.env[variable]
    if (code) {
      expect(home).toContain(`<meta name="${name}" content="${code}"`)
    } else {
      expect(home).not.toContain(`name="${name}"`)
    }
  })
})

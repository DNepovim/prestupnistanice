import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { z } from 'astro/zod'

import { DIST } from './pages'

const TRAINING_BOTS = [
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Meta-ExternalAgent',
]
const SEARCH_BOTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
]
const MARKDOWN_LINK = '<link rel="alternate" type="text/markdown" href="'

const readFile = (path: string) => readFileSync(join(DIST, path), 'utf8')

const robots = readFile('robots.txt')
const isProduction = robots.includes('Sitemap:')

const groups = robots.split('\n\n').map((group) => {
  const lines = group.split('\n').filter((line) => line !== '')
  return {
    agents: lines
      .filter((line) => line.startsWith('User-agent: '))
      .map((line) => line.slice('User-agent: '.length)),
    rules: lines.filter((line) => line.startsWith('Disallow: ')),
  }
})

const findGroup = (agent: string) => groups.find(({ agents }) => agents.includes(agent))

const vercelHeaders = z
  .object({
    headers: z.array(
      z.object({
        source: z.string(),
        headers: z.array(z.object({ key: z.string(), value: z.string() })),
      }),
    ),
  })
  .parse(JSON.parse(readFile('../../vercel.json'))).headers

const getHeader = (path: string, key: string) =>
  vercelHeaders
    .filter(({ source }) => new RegExp(`^${source}$`).test(path))
    .flatMap(({ headers }) => headers)
    .find((header) => header.key === key)?.value

const llms = readFile('llms.txt')
const llmsUrls = [...llms.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map(
  ([, url]) => url ?? '',
)

const toDistPath = ({ pathname }: URL) =>
  /\.[a-z0-9]+$/.test(pathname) ? pathname : join(pathname, 'index.html')

const bookSlugs = [...llms.matchAll(/\/knihy\/([^/)]+)\.md\)/g)].map(
  ([, slug]) => slug ?? '',
)

test.describe('robots.txt pro AI roboty', () => {
  test.skip(!isProduction, 'staging zakazuje vše')

  test('trénink je zakázaný celý web', () => {
    TRAINING_BOTS.forEach((bot) => {
      expect(findGroup(bot)?.rules).toEqual(['Disallow: /'])
    })
  })

  test('vyhledávací a uživatelské roboty smí všude kromě ukázek a interních částí', () => {
    SEARCH_BOTS.forEach((bot) => {
      expect(findGroup(bot)?.rules).toEqual([
        'Disallow: /api/',
        'Disallow: /interni/',
        'Disallow: /objednavka/',
        'Disallow: /ukazky/',
      ])
    })
  })

  test('ostatní roboty mají interní části zakázané a sitemapu', () => {
    expect(findGroup('*')?.rules).toEqual([
      'Disallow: /api/',
      'Disallow: /interni/',
      'Disallow: /objednavka/',
    ])
    expect(robots).toMatch(/^Sitemap: https?:\/\/.+\/sitemap-index\.xml$/m)
  })
})

test('hlavičky: /api/* nesou noindex, ukázky noai a noimageai', () => {
  expect(getHeader('/api/sklad', 'X-Robots-Tag')).toBe('noindex, nofollow')
  expect(getHeader('/api/kosmas/ben-a-velryby', 'X-Robots-Tag')).toBe('noindex, nofollow')
  expect(getHeader('/ukazky/ben-a-velryby/1.webp', 'X-Robots-Tag')).toBe(
    'noai, noimageai, noindex',
  )
})

test('llms.txt má popis, kontakt, sekce a odkazy, které existují', () => {
  expect(llms).toMatch(/^# Přestupní stanice$/m)
  expect(llms).toMatch(/^> .+/m)
  expect(llms).toMatch(/^Kontakt: .+@.+/m)
  ;['Knihy', 'Autoři', 'Události', 'Informace'].forEach((heading) => {
    expect(llms).toContain(`\n## ${heading}\n`)
  })
  expect(llmsUrls.length).toBeGreaterThan(0)
  const missing = llmsUrls.filter(
    (url) => !existsSync(join(DIST, toDistPath(new URL(url)))),
  )
  expect(missing).toEqual([])
  expect(llms).not.toContain('/ukazky/')
})

test('každá kniha má markdown verzi bez ukázek a odkaz rel=alternate', () => {
  expect(bookSlugs.length).toBeGreaterThan(0)
  bookSlugs.forEach((slug) => {
    const markdown = readFile(`knihy/${slug}.md`)
    expect(markdown).toMatch(/^# .+/)
    expect(markdown).toContain('## Autoři a spolupracovníci')
    expect(markdown).not.toContain('/ukazky/')
    const markdownUrl = llmsUrls.find((url) => url.endsWith(`/${slug}.md`)) ?? ''
    expect(readFile(`knihy/${slug}/index.html`)).toContain(
      `${MARKDOWN_LINK}${markdownUrl}"`,
    )
  })
})

const toText = (html: string) =>
  html
    .replace(/<[^<>]*>/g, ' ')
    .replaceAll('&nbsp;', ' ')
    .replace(/[\s\u00a0]+/g, ' ')

test('detail knihy má v HTML bez JS název, autory s rolemi, cenu, ISBN a anotaci', () => {
  const missing = bookSlugs.flatMap((slug) => {
    const markdown = readFile(`knihy/${slug}.md`)
    const text = toText(readFile(`knihy/${slug}/index.html`))
    const title = /^# (.+)$/m.exec(markdown)?.[1] ?? ''
    const price = /^- Cena: (.+)$/m.exec(markdown)?.[1]
    const isbn = /^- ISBN: (.+)$/m.exec(markdown)?.[1]
    const release = /^- Stav: připravujeme(?:, (.+))?$/m.exec(markdown)
    const annotation = /## Anotace\n\n(.+)/.exec(markdown)?.[1]
    const people = [...markdown.matchAll(/^- \[([^\]]+)\]\(.+\): .+$/gm)].map(
      ([, name]) => name ?? '',
    )
    const expected = [
      title.split(' ')[0],
      price,
      isbn,
      release ? 'Připravujeme' : undefined,
      release?.[1],
      annotation
        ?.replace(/[*_#>]/g, '')
        .split(' ')
        .slice(0, 3)
        .join(' '),
      ...people,
    ].filter((value) => value !== undefined && value !== '')
    return expected
      .filter((value) => !text.includes(toText(value ?? '').trim()))
      .map((value) => `${slug}: ${value ?? ''}`)
  })
  expect(missing).toEqual([])
})

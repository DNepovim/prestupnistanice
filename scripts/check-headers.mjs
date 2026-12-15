const [baseArg, ...flags] = process.argv.slice(2)

if (!baseArg) {
  console.error('Usage: node scripts/check-headers.mjs <base-url> [--api]')
  process.exit(2)
}

const base = new URL(baseArg)
const withApi = flags.includes('--api')
const isHttps = base.protocol === 'https:'

const SECURITY_HEADERS = {
  'cross-origin-opener-policy': /^same-origin$/,
  'permissions-policy': /^camera=\(\), microphone=\(\), geolocation=\(\)$/,
  'referrer-policy': /^strict-origin-when-cross-origin$/,
  'x-content-type-options': /^nosniff$/,
  'x-frame-options': /^DENY$/,
  'content-security-policy':
    /(?=.*default-src 'self')(?=.*object-src 'none')(?=.*base-uri 'self')(?=.*form-action 'self')(?=.*frame-ancestors 'none')(?=.*upgrade-insecure-requests)(?=.*connect-src 'self' https:\/\/gateway\.umami\.is;)(?=.*frame-src 'self' https:\/\/b2c\.cpost\.cz)(?=.*img-src 'self' data:;)(?=.*font-src 'self';)(?!.*unsafe-eval)(?!.*[\s'"]\*[\s;])(?!.*\shttp:)/,
  ...(isHttps && {
    'strict-transport-security': /^max-age=(\d{8,}); includeSubDomains; preload$/,
  }),
}

const HTML = 'text/html; charset=utf-8'
const PAGE_CACHE = 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400'
const NOINDEX = /^noindex, nofollow/

const merge = (...parts) => Object.assign({}, ...parts)

const fetchHead = (path, init) =>
  fetch(new URL(path, base), { redirect: 'manual', ...init })

const findAssetPath = async () => {
  const html = await (await fetchHead('/')).text()
  return html.match(/\/_astro\/[\w.-]+\.js/)?.[0]
}

const matches = (expected, actual) =>
  expected instanceof RegExp ? expected.test(actual ?? '') : expected === actual

const verify = ({ name, status, headers, absent = [] }, response) => {
  const statusFailure =
    status === undefined || [status].flat().includes(response.status)
      ? []
      : [`status ${String(response.status)}, expected ${String([status].flat())}`]
  const headerFailures = Object.entries(headers)
    .filter(([key, expected]) => !matches(expected, response.headers.get(key)))
    .map(
      ([key, expected]) =>
        `${key}: got "${response.headers.get(key) ?? ''}", expected ${String(expected)}`,
    )
  const absentFailures = absent
    .filter((key) => response.headers.has(key))
    .map((key) => `${key}: must be absent`)
  return { name, failures: [...statusFailure, ...headerFailures, ...absentFailures] }
}

const staticChecks = (assetPath) => [
  {
    name: 'HTML /',
    path: '/',
    status: 200,
    headers: merge(SECURITY_HEADERS, {
      'cache-control': PAGE_CACHE,
      'content-type': HTML,
    }),
    absent: ['set-cookie', 'x-robots-tag'],
  },
  {
    name: 'HTML /knihy/',
    path: '/knihy/',
    status: 200,
    headers: merge(SECURITY_HEADERS, { 'cache-control': PAGE_CACHE }),
    absent: ['set-cookie', 'x-robots-tag'],
  },
  {
    name: '/_astro asset',
    path: assetPath ?? '/_astro/missing.js',
    status: 200,
    headers: merge(SECURITY_HEADERS, {
      'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'content-type': /^(text|application)\/javascript/,
    }),
  },
  {
    name: 'PDF /recenze',
    path: '/recenze/svet-mlceni-katolicky-tydenik.pdf',
    status: 200,
    headers: merge(SECURITY_HEADERS, {
      'x-frame-options': 'SAMEORIGIN',
      'content-security-policy': /frame-ancestors 'self'/,
      'content-type': 'application/pdf',
    }),
  },
  {
    name: 'image /email',
    path: '/email/logo.png',
    status: 200,
    headers: merge(SECURITY_HEADERS, {
      'cache-control': 'public, max-age=86400, s-maxage=86400',
      'content-type': 'image/png',
    }),
  },
  {
    name: 'noindex /kosik/',
    path: '/kosik/',
    status: 200,
    headers: { 'x-robots-tag': NOINDEX },
  },
  {
    name: 'noindex /newsletter/potvrzeno/',
    path: '/newsletter/potvrzeno/',
    status: 200,
    headers: { 'x-robots-tag': NOINDEX },
  },
  {
    name: 'noindex /dekujeme',
    path: '/dekujeme',
    headers: { 'x-robots-tag': NOINDEX, 'cache-control': 'no-store' },
  },
  {
    name: 'internal /interni/',
    path: '/interni/',
    headers: {
      'x-robots-tag': 'noindex, nofollow, noarchive',
      'cache-control': 'no-store',
    },
  },
  {
    name: 'order status with an invalid token /objednavka/',
    path: '/objednavka/neplatny-token',
    status: 404,
    headers: {
      'x-robots-tag': 'noindex, nofollow, noarchive',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
    },
  },
  {
    name: 'robots.txt',
    path: '/robots.txt',
    status: 200,
    headers: { 'content-type': /^text\/plain/, 'cache-control': PAGE_CACHE },
  },
  {
    name: 'sitemap-index.xml',
    path: '/sitemap-index.xml',
    status: 200,
    headers: { 'content-type': /xml/, 'x-content-type-options': 'nosniff' },
  },
  {
    name: '404',
    path: '/this-page-does-not-exist',
    status: 404,
    headers: merge(SECURITY_HEADERS, { 'content-type': HTML }),
  },
  {
    name: 'redirect of the renamed book',
    path: '/knihy/ben-a-velryba',
    status: [301, 308],
    headers: { location: /^(https?:\/\/[^/]+)?\/knihy\/ben-a-velryby\/?$/ },
  },
]

const apiChecks = [
  {
    name: 'API 415 newsletter',
    path: '/api/prihlaseni-k-odberu',
    init: { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' },
    status: 415,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
    absent: ['set-cookie'],
  },
  {
    name: 'API 415 order',
    path: '/api/objednavka',
    init: { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' },
    status: 415,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  },
  {
    name: 'API GET order (method not allowed)',
    path: '/api/objednavka',
    status: [404, 405],
    headers: { 'cache-control': 'no-store' },
  },
  {
    name: 'API notion webhook (unsigned)',
    path: '/api/notion-webhook',
    init: { method: 'POST', body: '{}' },
    status: [401, 503],
    headers: { 'cache-control': 'no-store' },
    absent: ['set-cookie'],
  },
  {
    name: 'API stock',
    path: '/api/sklad',
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  },
]

const runCheck = async ({ path, init, ...check }) =>
  verify(check, await fetchHead(path, init))

const assetPath = await findAssetPath()
const results = await Promise.all(
  [...staticChecks(assetPath), ...(withApi ? apiChecks : [])].map(runCheck),
)

results.forEach(({ name, failures }) => {
  console.log(`${failures.length === 0 ? 'OK  ' : 'FAIL'} ${name}`)
  failures.forEach((failure) => console.log(`       ${failure}`))
})

const failed = results.filter(({ failures }) => failures.length > 0).length
console.log(
  `\n${String(results.length - failed)}/${String(results.length)} checks passed`,
)
process.exit(failed === 0 ? 0 : 1)

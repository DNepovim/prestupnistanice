// @ts-check
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import svelte from '@astrojs/svelte'
import vercel from '@astrojs/vercel'
import sentry from '@sentry/astro'
import tailwindcss from '@tailwindcss/vite'
import icon from 'astro-icon'
import { defineConfig } from 'astro/config'
import { loadEnv } from 'vite'

import { envConfig } from './env.config.ts'
import { iconPaths } from './icon-paths.plugin.ts'

const { SITE_URL } = loadEnv(process.env.SITE_URL ?? '', process.cwd(), '')
const { VERCEL_URL } = loadEnv(process.env.VERCEL_URL ?? '', process.cwd(), '')
const { ENV_NAME } = loadEnv(process.env.ENV_NAME ?? '', process.cwd(), '')

const hasSentryAuthToken = Boolean(process.env.SENTRY_AUTH_TOKEN)

const EXCLUDED_FROM_SITEMAP = [
  '/interni',
  '/dekujeme',
  '/objednavka',
  '/kosik',
  '/newsletter/potvrzeno',
  '/404',
]

const isPublicPage = (page: string) => {
  const { pathname } = new URL(page)
  return !EXCLUDED_FROM_SITEMAP.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  )
}

export default defineConfig({
  env: envConfig,
  compressHTML: true,
  trailingSlash: 'never',
  site: SITE_URL ?? (VERCEL_URL ? `https://${VERCEL_URL}` : 'http://localhost:4321/'),

  integrations: [
    mdx(),
    sitemap({
      filter: isPublicPage,
      lastmod: ENV_NAME === 'production' ? new Date() : undefined,
    }),
    icon(),
    svelte(),
    sentry({
      enabled: { client: false, server: true },
      telemetry: false,
      errorHandler: (error) => {
        console.warn(`[sentry] source maps upload failed: ${error.message}`)
      },
      sourcemaps: { upload: hasSentryAuthToken, injectDebugIds: hasSentryAuthToken },
    }),
  ],

  vite: {
    plugins: [...tailwindcss(), iconPaths()],
  },

  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },

  adapter: vercel({
    maxDuration: 60,
  }),
})

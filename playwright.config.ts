import { defineConfig, devices } from '@playwright/test'

const hasCustomPort = process.env.E2E_PORT !== undefined
const PORT = Number(process.env.E2E_PORT ?? 4540)
const BASE_URL = `http://localhost:${String(PORT)}`
const isCi = Boolean(process.env.CI)

const DESKTOP_VIEWPORT = { width: 1280, height: 800 }
const MOBILE_VIEWPORT = { width: 390, height: 844 }

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  workers: 2,
  reporter: isCi ? [['list'], ['html', { open: 'never' }]] : 'list',
  outputDir: 'test-results',
  use: {
    baseURL: BASE_URL,
    locale: 'cs-CZ',
    reducedMotion: 'reduce',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node e2e/serve.ts',
    url: BASE_URL,
    reuseExistingServer: !isCi && !hasCustomPort,
    timeout: 30_000,
  },
  projects: [
    {
      name: 'e2e',
      testMatch: '**/*.e2e.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: DESKTOP_VIEWPORT },
    },
    {
      name: 'a11y-desktop',
      testMatch: '**/*.a11y.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: DESKTOP_VIEWPORT },
    },
    {
      name: 'a11y-mobile',
      testMatch: '**/*.a11y.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: MOBILE_VIEWPORT },
    },
  ],
})

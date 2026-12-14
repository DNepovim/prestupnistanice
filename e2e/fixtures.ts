import { test as base, expect } from '@playwright/test'

import { stubDefaults, stubThanksPage } from './mocks'

type Fixtures = {
  problems: string[]
}

export const test = base.extend<Fixtures>({
  page: async ({ page }, use) => {
    await stubDefaults(page)
    await stubThanksPage(page)
    await use(page)
  },
  problems: async ({ page }, use) => {
    const problems: string[] = []
    page.on('pageerror', (error) => {
      problems.push(`pageerror: ${error.message}`)
    })
    page.on('console', (message) => {
      if (message.type() === 'error') {
        problems.push(`console.error: ${message.text()} ${message.location().url}`)
      }
    })
    await use(problems)
  },
})

export { expect }

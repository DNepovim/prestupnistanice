import type { Page } from '@playwright/test'

const ISLAND_SELECTOR = 'astro-island[component-url*="NAME."]'

export const waitForIsland = async (page: Page, name: string) => {
  await page
    .locator(`${ISLAND_SELECTOR.replace('NAME', name)}:not([ssr])`)
    .first()
    .waitFor({ state: 'attached' })
}

export const waitForEagerIslands = async (page: Page) => {
  await page.waitForFunction(
    () =>
      document.querySelectorAll(
        'astro-island[client="load"][ssr], astro-island[client="idle"][ssr]',
      ).length === 0,
  )
}

export const waitForOnlyIslands = async (page: Page) => {
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll('astro-island[client="only"]')).every(
      (island) => island.children.length > 0 && !island.textContent.includes('Načítám'),
    ),
  )
}

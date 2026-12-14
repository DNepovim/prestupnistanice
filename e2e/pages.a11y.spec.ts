import { expectAccessible } from './assertions'
import { test } from './fixtures'
import { waitForEagerIslands, waitForOnlyIslands } from './islands'
import { buildOrderResult, seedOrderResult } from './mocks'
import { getScannedUrls, THANKS_URL } from './pages'

getScannedUrls().forEach((url) => {
  test(`stránka ${url}`, async ({ page }) => {
    if (url === THANKS_URL) {
      await seedOrderResult(page, buildOrderResult())
    }
    await page.goto(url)
    await waitForEagerIslands(page)
    await waitForOnlyIslands(page)
    await expectAccessible(page, url)
  })
})

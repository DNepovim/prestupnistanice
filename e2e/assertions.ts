import type { Page } from '@playwright/test'

import { scanPage, type Finding } from './axe'
import { getKnownFindings, isRecording, isSameFinding, recordFindings } from './baseline'
import { expect, test } from './fixtures'

const describeFindings = (findings: readonly Finding[]) =>
  findings.map(({ rule, target }) => `${rule}: ${target}`)

export const expectAccessible = async (page: Page, name: string) => {
  const width = page.viewportSize()?.width ?? 0
  const key = `${name}@${String(width)}`
  const { blocking, informational } = await scanPage(page)

  if (isRecording) {
    recordFindings(key, blocking)
    return
  }

  if (informational.length > 0) {
    test.info().annotations.push({
      type: 'a11y-informational',
      description: describeFindings(informational).join('\n'),
    })
    console.log(
      `[a11y moderate/minor] ${key}\n${describeFindings(informational).join('\n')}`,
    )
  }

  const known = getKnownFindings(key)
  const fresh = blocking.filter(
    (finding) => !known.some((k) => isSameFinding(k, finding)),
  )
  const stale = known.filter(
    (k) => !blocking.some((finding) => isSameFinding(k, finding)),
  )

  expect(describeFindings(fresh), `Nové nálezy přístupnosti na ${key}`).toEqual([])
  expect(
    describeFindings(stale),
    `Zastaralé záznamy v e2e/a11y-baseline.json pro ${key}, odstraňte je (pnpm a11y:baseline)`,
  ).toEqual([])
}

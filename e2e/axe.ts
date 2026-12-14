import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const DECORATIVE_SELECTOR = '[data-decorative]'

export type Finding = {
  rule: string
  target: string
}

type Scan = {
  blocking: Finding[]
  informational: Finding[]
}

const BLOCKING_IMPACTS = ['serious', 'critical']

export const scanPage = async (
  page: Page,
  exclude = DECORATIVE_SELECTOR,
): Promise<Scan> => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(AXE_TAGS)
    .exclude(exclude)
    .analyze()
  const findings = violations.flatMap((violation) =>
    violation.nodes.map((node) => ({
      impact: node.impact ?? violation.impact ?? 'minor',
      finding: { rule: violation.id, target: node.target.join(' ') },
    })),
  )
  const toFindings = (isBlocking: boolean) =>
    findings
      .filter(({ impact }) => BLOCKING_IMPACTS.includes(impact) === isBlocking)
      .map(({ finding }) => finding)
  return { blocking: toFindings(true), informational: toFindings(false) }
}

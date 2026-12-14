import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'astro/zod'

const RECORD_DIR = join(import.meta.dirname, '..', 'test-results', 'a11y-findings')
const BASELINE_FILE = join(import.meta.dirname, 'a11y-baseline.json')

const recordSchema = z.object({
  key: z.string(),
  findings: z.array(z.object({ rule: z.string(), target: z.string() })),
})

type Finding = z.infer<typeof recordSchema>['findings'][number]

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

const describe = ({ rule, target }: Finding) => `${rule} ${target}`

const unique = (findings: Finding[]) =>
  [...new Map(findings.map((finding) => [describe(finding), finding])).values()].toSorted(
    (a, b) => compare(describe(a), describe(b)),
  )

const recorded = readdirSync(RECORD_DIR)
  .filter((name) => name.endsWith('.json'))
  .map((name) =>
    recordSchema.parse(JSON.parse(readFileSync(join(RECORD_DIR, name), 'utf8'))),
  )
  .filter(({ findings }) => findings.length > 0)
  .toSorted((a, b) => compare(a.key, b.key))

const baseline = Object.fromEntries(
  recorded.map(({ key, findings }) => [key, unique(findings)]),
)

writeFileSync(BASELINE_FILE, `${JSON.stringify(baseline, null, 2)}\n`)

const total = Object.values(baseline).reduce((sum, findings) => sum + findings.length, 0)
console.log(
  `Baseline: ${String(Object.keys(baseline).length)} stránek, ${String(total)} nálezů`,
)

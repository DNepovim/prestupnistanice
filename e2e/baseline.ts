import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'astro/zod'

import type { Finding } from './axe'

const BASELINE_FILE = join(import.meta.dirname, 'a11y-baseline.json')
const RECORD_DIR = join(import.meta.dirname, '..', 'test-results', 'a11y-findings')

const baselineSchema = z.record(
  z.string(),
  z.array(z.object({ rule: z.string(), target: z.string() })),
)

export const isRecording = Boolean(process.env.A11Y_RECORD)

const readBaseline = () =>
  baselineSchema.parse(JSON.parse(readFileSync(BASELINE_FILE, 'utf8')))

export const getKnownFindings = (key: string): Finding[] => readBaseline()[key] ?? []

export const isSameFinding = (a: Finding, b: Finding) =>
  a.rule === b.rule && a.target === b.target

export const recordFindings = (key: string, findings: readonly Finding[]) => {
  mkdirSync(RECORD_DIR, { recursive: true })
  writeFileSync(
    join(RECORD_DIR, `${encodeURIComponent(key)}.json`),
    JSON.stringify({ key, findings }),
  )
}

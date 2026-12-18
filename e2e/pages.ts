import { existsSync, readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

export const DIST = join(import.meta.dirname, '..', 'dist', 'client')

const collectIndexFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) {
      return collectIndexFiles(path)
    }
    return entry.name === 'index.html' ? [path] : []
  })

const toUrl = (file: string) => {
  const directory = relative(DIST, join(file, '..')).split(sep).join('/')
  return directory === '' ? '/' : `/${directory}`
}

const NOT_FOUND_URL = '/404'
export const THANKS_URL = '/dekujeme'

export const getBuiltUrls = () => {
  if (!existsSync(DIST)) {
    throw new Error('Chybí dist/client. Nejdřív spusťte pnpm build.')
  }
  return collectIndexFiles(DIST)
    .map(toUrl)
    .toSorted((a, b) => a.localeCompare(b))
}

export const getScannedUrls = () => [...getBuiltUrls(), THANKS_URL, NOT_FOUND_URL]

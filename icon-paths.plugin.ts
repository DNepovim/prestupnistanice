import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Plugin } from 'vite'

import { ICON_NAMES } from './src/utils/iconNames.ts'

const VIRTUAL_ID = 'virtual:icon-paths'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

type IconSet = {
  width: number
  height: number
  icons: Record<string, { body: string }>
}

const extractPath = (body: string) => /\sd="([^"]+)"/.exec(body)?.[1] ?? ''

export const iconPaths = (): Plugin => ({
  name: 'icon-paths',
  resolveId: (id) => (id === VIRTUAL_ID ? RESOLVED_ID : undefined),
  load: (id) => {
    if (id !== RESOLVED_ID) return undefined
    const iconSet = JSON.parse(
      readFileSync(
        createRequire(import.meta.url).resolve('@iconify-json/ph/icons.json'),
        'utf8',
      ),
    ) as IconSet
    const paths = Object.fromEntries(
      ICON_NAMES.map((name) => [name, extractPath(iconSet.icons[name]?.body ?? '')]),
    )
    return [
      `export const ICON_PATHS = ${JSON.stringify(paths)}`,
      `export const ICON_VIEW_BOX = ${JSON.stringify(`0 0 ${String(iconSet.width)} ${String(iconSet.height)}`)}`,
    ].join('\n')
  },
})

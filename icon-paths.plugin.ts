import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { z } from 'astro/zod'
import type { Plugin } from 'vite'

import { ICON_NAMES } from './src/utils/iconNames.ts'

const VIRTUAL_ID = 'virtual:icon-paths'
const RESOLVED_ID = `\0${VIRTUAL_ID}`

const iconSetSchema = z.object({
  width: z.number(),
  height: z.number(),
  icons: z.record(z.string(), z.object({ body: z.string() })),
})

const extractPath = (name: string, body: string) => {
  const paths = [...body.matchAll(/\sd="([^"]+)"/g)].flatMap((match) => match[1] ?? [])
  if (paths.length === 0) throw new Error(`Icon "${name}" has no path data`)
  return paths.join(' ')
}

export const iconPaths = (): Plugin => ({
  name: 'icon-paths',
  resolveId: (id) => (id === VIRTUAL_ID ? RESOLVED_ID : undefined),
  load: (id) => {
    if (id !== RESOLVED_ID) return undefined
    const iconSet = iconSetSchema.parse(
      JSON.parse(
        readFileSync(
          createRequire(import.meta.url).resolve('@iconify-json/ph/icons.json'),
          'utf8',
        ),
      ),
    )
    const paths = Object.fromEntries(
      ICON_NAMES.map((name) => {
        const icon = iconSet.icons[name]
        if (!icon) throw new Error(`Icon "${name}" is missing in @iconify-json/ph`)
        return [name, extractPath(name, icon.body)]
      }),
    )
    return [
      `export const ICON_PATHS = ${JSON.stringify(paths)}`,
      `export const ICON_VIEW_BOX = ${JSON.stringify(`0 0 ${String(iconSet.width)} ${String(iconSet.height)}`)}`,
    ].join('\n')
  },
})

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE_URL = process.env.EMAIL_SITE_URL ?? 'https://www.knihyprestupnistanice.cz'

const emailDir = dirname(fileURLToPath(import.meta.url))
const distDir = join(emailDir, 'dist')

const emails = [
  {
    file: 'potvrzeni-odberu.html',
    title: 'Potvrďte odběr novinek z Přestupní stanice',
    preheader: 'Potvrďte odběr novinek z Přestupní stanice jedním kliknutím.',
  },
  {
    file: 'novinka.html',
    title: 'Ben a velryby – nová kniha z Přestupní stanice',
    preheader:
      'Ben a jeho dědeček milují společné pozorování velryb. Nová kniha vyjde v prosinci 2026.',
  },
]

const frame = await readFile(join(emailDir, 'arch.html'), 'utf8')

const render = ({ title, preheader }, content) =>
  frame
    .replaceAll('[[title]]', title)
    .replaceAll('[[preheader]]', preheader)
    .replace('[[content]]', () => content.trimEnd())
    .replaceAll('[[siteUrl]]', SITE_URL)

await mkdir(distDir, { recursive: true })

await Promise.all(
  emails.map(async (email) => {
    const content = await readFile(join(emailDir, email.file), 'utf8')
    await writeFile(join(distDir, email.file), render(email, content))
    console.log(`email/dist/${email.file}`)
  }),
)

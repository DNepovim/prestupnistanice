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

const NEWSLETTER_ONLY = /<!--newsletter-->[\s\S]*?<!--\/newsletter-->/g
const NEWSLETTER_MARKERS = /\n?<!--\/?newsletter-->(?=\n)|<!--\/?newsletter-->/g

const render = ({ title, preheader }, content) =>
  frame
    .replace(NEWSLETTER_MARKERS, '')
    .replaceAll('[[title]]', title)
    .replaceAll('[[preheader]]', preheader)
    .replace('[[content]]', () => content.trimEnd())
    .replaceAll('[[siteUrl]]', SITE_URL)

const generatedPath = join(
  emailDir,
  '..',
  'src',
  'utils',
  'email',
  'archFrame.generated.ts',
)

const [head = '', tail = ''] = frame.replace(NEWSLETTER_ONLY, '').split('[[content]]')

const quote = (value) =>
  `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n')}'`

await mkdir(join(emailDir, '..', 'src', 'utils', 'email'), { recursive: true })
await mkdir(distDir, { recursive: true })
await writeFile(
  generatedPath,
  `export const ARCH_HEAD = ${quote(head)}\n\nexport const ARCH_TAIL = ${quote(tail)}\n`,
)
console.log('src/utils/email/archFrame.generated.ts')

await Promise.all(
  emails.map(async (email) => {
    const content = await readFile(join(emailDir, email.file), 'utf8')
    await writeFile(join(distDir, email.file), render(email, content))
    console.log(`email/dist/${email.file}`)
  }),
)

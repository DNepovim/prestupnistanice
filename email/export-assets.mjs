import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = join(root, 'public', 'email')

const LOGO_WIDTH = 520
const COVER_WIDTH = 520
const DEFAULT_COVER_SLUGS = ['ben-a-velryby']

const logoVariants = [
  { file: 'logo.png', color: '#000000' },
  { file: 'logo-dark.png', color: '#f4f1ea' },
]

const LOGO_FILL = 'fill="#000000"'
const logoSource = await readFile(join(root, 'email', 'logo.svg'), 'utf8')

const exportLogo = async ({ file, color }) => {
  if (!logoSource.includes(LOGO_FILL)) {
    throw new Error(
      `email/logo.svg neobsahuje ${LOGO_FILL}, varianta ${file} nejde obarvit`,
    )
  }
  const svg = logoSource.replace(LOGO_FILL, `fill="${color}"`)
  await sharp(Buffer.from(svg), { density: 600 })
    .resize({ width: LOGO_WIDTH })
    .png({ compressionLevel: 9 })
    .toFile(join(outputDir, file))
  return file
}

const exportCover = async (slug) => {
  const file = `${slug}.png`
  await sharp(join(root, 'src', 'content', 'images', 'books', slug, 'cover.png'))
    .resize({ width: COVER_WIDTH })
    .png({ compressionLevel: 9, palette: true, quality: 90 })
    .toFile(join(outputDir, file))
  return file
}

const slugs = process.argv.slice(2)
const coverSlugs = slugs.length > 0 ? slugs : DEFAULT_COVER_SLUGS

const exported = await Promise.all([
  ...logoVariants.map(exportLogo),
  ...coverSlugs.map(exportCover),
])

exported.forEach((file) => {
  console.log(`public/email/${file}`)
})

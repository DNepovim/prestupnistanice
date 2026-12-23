import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer, type ServerResponse } from 'node:http'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('../dist/client', import.meta.url)))
const PORT = Number(process.env.E2E_PORT ?? 4540)

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

const isFile = async (path: string) => {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

const resolveFile = async (pathname: string) => {
  const target = resolve(join(ROOT, normalize(decodeURIComponent(pathname))))
  if (target !== ROOT && !target.startsWith(`${ROOT}${sep}`)) {
    return undefined
  }
  const candidates = [target, join(target, 'index.html'), `${target}.html`]
  const found = await Promise.all(candidates.map(isFile))
  return candidates.find((_, index) => found[index])
}

const send = (response: ServerResponse, status: number, file: string) => {
  response.writeHead(status, {
    'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  })
  createReadStream(file).pipe(response)
}

const server = createServer((request, response) => {
  void handle(request.url ?? '/', response)
})

const handle = async (url: string, response: ServerResponse) => {
  const { pathname } = new URL(url, 'http://localhost')
  const file = await resolveFile(pathname).catch(() => undefined)
  if (file !== undefined) {
    send(response, 200, file)
    return
  }
  send(response, 404, join(ROOT, '404.html'))
}

server.listen(PORT, () => {
  console.log(`Serving ${ROOT} on http://localhost:${String(PORT)}`)
})

const shutdown = () => {
  server.close(() => process.exit(0))
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

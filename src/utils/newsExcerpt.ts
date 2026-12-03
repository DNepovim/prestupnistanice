const MAX_LENGTH = 280

export const getNewsExcerpt = (body: string) => {
  const paragraph = (body.split(/\n\s*\n/)[0] ?? '')
    .replace(/\[([^\]]{1,300})\]\([^)]{1,300}\)/g, '$1')
    .replace(/[*_#>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (paragraph.length <= MAX_LENGTH) {
    return paragraph
  }

  const cut = paragraph.slice(0, MAX_LENGTH)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut
    .slice(0, lastSpace > 0 ? lastSpace : MAX_LENGTH)
    .trimEnd()
    .replace(/[,.;:–-]$/, '')}…`
}

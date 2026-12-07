const NOTION_TEXT_LIMIT = 2000

export type RichTextPart = {
  type: 'text'
  text: { content: string; link?: { url: string } }
}

export const chunkText = (value: string, size = NOTION_TEXT_LIMIT): string[] =>
  value === ''
    ? []
    : Array.from({ length: Math.ceil(value.length / size) }, (_, index) =>
        value.slice(index * size, (index + 1) * size),
      )

export const richText = (value: string, url?: string): RichTextPart[] =>
  chunkText(value).map((content) => ({
    type: 'text',
    text: url === undefined ? { content } : { content, link: { url } },
  }))

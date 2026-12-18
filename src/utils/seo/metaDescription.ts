import { isNonEmptyString } from 'narrowland'

import { typo, type Lang } from '@/utils/locale/lang'

const META_DESCRIPTION_MIN = 70
const META_DESCRIPTION_MAX = 160

export const SITE_DESCRIPTION =
  'Přestupní stanice je rodinné knižní nakladatelství, které se ve své ediční činnosti soustředí na kvalitní nekomerční tituly.'

const SENTENCE_END = /[.!?…]$/

const toPlainText = (markdown: string) =>
  markdown
    .replace(/\[([^\][]*)\]\([^()]*\)/g, '$1')
    .replace(/<[^<>]*>/g, ' ')
    .replace(/[*_#>`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export const getFirstParagraph = (markdown: string) =>
  toPlainText(markdown.trim().split(/\n\s*\n/)[0] ?? '')

const endSentence = (text: string) => (SENTENCE_END.test(text) ? text : `${text}.`)

const truncate = (text: string) => {
  if (text.length <= META_DESCRIPTION_MAX) {
    return text
  }
  const head = text.slice(0, META_DESCRIPTION_MAX)
  const sentenceEnd = Math.max(
    head.lastIndexOf('. '),
    head.lastIndexOf('! '),
    head.lastIndexOf('? '),
  )
  if (sentenceEnd + 1 >= META_DESCRIPTION_MIN) {
    return head.slice(0, sentenceEnd + 1)
  }
  const wordCut = text.slice(0, META_DESCRIPTION_MAX - 1).lastIndexOf(' ')
  const cut = wordCut >= META_DESCRIPTION_MIN ? wordCut : META_DESCRIPTION_MAX - 1
  return `${text
    .slice(0, cut)
    .trimEnd()
    .replace(/[,;:–-]$/, '')}…`
}

export const getMetaDescription = (
  candidates: readonly (string | undefined)[],
  lang: Lang = 'cs',
) => {
  const parts = [...candidates, lang === 'cs' ? SITE_DESCRIPTION : undefined]
    .filter(isNonEmptyString)
    .map((candidate) => typo(toPlainText(candidate), lang))
    .filter(isNonEmptyString)

  const joined = parts.reduce<string>((text, part) => {
    if (text.length >= META_DESCRIPTION_MIN) {
      return text
    }
    return text === '' ? part : `${endSentence(text)} ${part}`
  }, '')

  return truncate(joined)
}

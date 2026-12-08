import { isNonEmptyArray, isOneOf } from 'narrowland'
import type { Patterns } from 'tex-linebreak'
import { createHyphenator, justifyContent, unjustifyContent } from 'tex-linebreak'

import { getHangWidth, getTrailingHang } from './hang'

type PatternLang = 'cs' | 'de' | 'en'

type Hyphenator = ReturnType<typeof createHyphenator>

const MARKER = 'insertedByTexLinebreak'
const HANG_CLASS = 'hang'
const DEBOUNCE_MS = 150
const PREFETCH_MARGIN = '500px 0px'
const TEXT_BLOCKS = 'p, h2, h3, h4, li, blockquote'

const PATTERN_LOADERS = {
  cs: () => import('hyphenation.cs'),
  de: () => import('hyphenation.de'),
  en: () => import('hyphenation.en-us'),
} as const satisfies Record<PatternLang, () => Promise<{ default: Patterns }>>

const getPatternLang = (): PatternLang => {
  const { lang } = document.documentElement
  return isOneOf(lang, ['en', 'de']) ? lang : 'cs'
}

const loadHyphenator = async (): Promise<Hyphenator> =>
  createHyphenator((await PATTERN_LOADERS[getPatternLang()]()).default)

const mark = (node: Node) => {
  Reflect.set(node, MARKER, true)
}

const isMarked = (node: Node) => Object.prototype.hasOwnProperty.call(node, MARKER)

const isHidden = (node: Node) =>
  Boolean(node.parentElement?.closest('[aria-hidden="true"]'))

const collect = (walker: TreeWalker, nodes: Node[] = []): Node[] => {
  const next = walker.nextNode()
  if (!next) {
    return nodes
  }
  nodes.push(next)
  return collect(walker, nodes)
}

const getTexts = (root: HTMLElement) =>
  collect(document.createTreeWalker(root, NodeFilter.SHOW_TEXT)).flatMap((node) =>
    node instanceof Text ? [node] : [],
  )

const getLines = (paragraph: HTMLElement) =>
  collect(
    document.createTreeWalker(paragraph, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT),
  ).reduce<Text[][]>(
    (lines, node) => {
      if (node instanceof HTMLBRElement && isMarked(node)) {
        return [...lines, []]
      }
      if (node instanceof Text && !isHidden(node)) {
        return [...lines.slice(0, -1), [...(lines.at(-1) ?? []), node]]
      }
      return lines
    },
    [[]],
  )

const measureChar = (node: Text, index: number) => {
  const range = document.createRange()
  range.setStart(node, index)
  range.setEnd(node, index + 1)
  return range.getBoundingClientRect().width
}

const wrapHang = (node: Text, index: number, width: number) => {
  const target = index > 0 ? node.splitText(index) : node
  if (target.length > 1) {
    target.splitText(1)
  }
  const span = document.createElement('span')
  span.className = HANG_CLASS
  span.style.marginRight = `${String(-width)}px`
  mark(span)
  target.replaceWith(span)
  span.append(target)
}

const widenSpacing = (line: Text[], extra: number) => {
  new Set(line.map((node) => node.parentElement)).forEach((element) => {
    if (element && isMarked(element)) {
      element.style.wordSpacing = `${String(parseFloat(element.style.wordSpacing) + extra)}px`
    }
  })
}

const hangLine = (line: Text[]) => {
  const last = line.at(-1)
  const spaces = (
    line
      .map((node) => node.data)
      .join('')
      .trim()
      .match(/\s+/g) ?? []
  ).length
  const hang = last && getTrailingHang(last.data)
  if (!last || !hang || spaces === 0) {
    return
  }
  const width = getHangWidth(measureChar(last, hang.index), hang.char)
  if (width <= 0) {
    return
  }
  widenSpacing(line, width / spaces)
  wrapHang(last, hang.index, width)
}

const hangParagraph = (paragraph: HTMLElement) => {
  getLines(paragraph)
    .slice(0, -1)
    .forEach((line) => {
      hangLine(line)
    })
}

const resetParagraph = (paragraph: HTMLElement) => {
  unjustifyContent(paragraph)
  paragraph.style.whiteSpace = ''
}

const hasLineBreaks = (paragraph: HTMLElement) =>
  getComputedStyle(paragraph).whiteSpace.startsWith('pre') &&
  paragraph.textContent.includes('\n')

const getSizeContainer = (element: HTMLElement): HTMLElement => {
  const parent = element.parentElement
  if (!parent) {
    return element
  }
  return getComputedStyle(parent).containerType === 'normal'
    ? getSizeContainer(parent)
    : parent
}

const getMinWidth = (container: HTMLElement) =>
  Number(container.getAttribute('data-justify-min') ?? 0) *
  parseFloat(getComputedStyle(document.documentElement).fontSize)

const justifyParagraphs = (paragraphs: HTMLElement[], hyphenator: Hyphenator) => {
  justifyContent(paragraphs, hyphenator)
  paragraphs.forEach(hangParagraph)
}

const activate = (container: HTMLElement, hyphenator: Hyphenator) => {
  const paragraphs = Array.from(container.querySelectorAll('p')).filter(
    (paragraph) => !hasLineBreaks(paragraph),
  )
  const sizeContainer = getSizeContainer(container)
  const getKey = () =>
    `${String(container.clientWidth)}/${String(sizeContainer.clientWidth)}`
  const state = { key: '', timer: 0 }

  const run = () => {
    state.key = getKey()
    paragraphs.forEach(resetParagraph)
    const isFits =
      container.clientWidth > 0 &&
      sizeContainer.clientWidth >= getMinWidth(container) &&
      isNonEmptyArray(paragraphs)
    container.toggleAttribute('data-justify-active', isFits)
    if (!isFits) {
      return
    }
    justifyParagraphs(paragraphs, hyphenator)
    container.dispatchEvent(new CustomEvent('justified', { bubbles: true }))
  }

  const resizeObserver = new ResizeObserver(() => {
    if (getKey() !== state.key) {
      window.clearTimeout(state.timer)
      state.timer = window.setTimeout(run, DEBOUNCE_MS)
    }
  })
  resizeObserver.observe(container)
  resizeObserver.observe(sizeContainer)
  run()
}

const getSelectedText = (container: HTMLElement, range: Range) =>
  getTexts(container)
    .filter((node) => range.intersectsNode(node) && !isMarked(node) && !isHidden(node))
    .map((node) => ({
      block: node.parentElement?.closest(TEXT_BLOCKS) ?? null,
      text: node.data.slice(
        node === range.startContainer ? range.startOffset : 0,
        node === range.endContainer ? range.endOffset : node.length,
      ),
    }))
    .reduce<{ block: Element | null; text: string }[]>((groups, part) => {
      const last = groups.at(-1)
      return last?.block === part.block
        ? [...groups.slice(0, -1), { block: part.block, text: last.text + part.text }]
        : [...groups, part]
    }, [])
    .map(({ text }) => text.replace(/\s+/g, ' ').trim())
    .join('\n\n')

const handleCopy = (event: ClipboardEvent) => {
  const selection = document.getSelection()
  const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null
  const ancestor = range?.commonAncestorContainer
  const container = (
    ancestor instanceof Element ? ancestor : ancestor?.parentElement
  )?.closest<HTMLElement>('[data-justify-active]')
  if (!range || !container || !event.clipboardData) {
    return
  }
  event.clipboardData.setData('text/plain', getSelectedText(container, range))
  event.preventDefault()
}

document.addEventListener('copy', handleCopy)

export const justifyAll = async () => {
  const containers = Array.from(
    document.querySelectorAll<HTMLElement>('[data-justify]'),
  ).filter((container) => !container.hasAttribute('data-justify-ready'))
  if (!isNonEmptyArray(containers)) {
    return
  }
  containers.forEach((container) => {
    container.setAttribute('data-justify-ready', '')
  })
  const [hyphenator] = await Promise.all([loadHyphenator(), document.fonts.ready])
  const observer = new IntersectionObserver(
    (entries, self) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach(({ target }) => {
          self.unobserve(target)
          if (target instanceof HTMLElement) {
            activate(target, hyphenator)
          }
        })
    },
    { rootMargin: PREFETCH_MARGIN },
  )
  containers.forEach((container) => {
    observer.observe(container)
  })
}

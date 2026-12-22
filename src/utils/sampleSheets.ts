const SHEET_CLASS =
  'absolute border border-brand-first-300/70 bg-paper shadow-[0_1px_2px_rgba(0,0,0,0.15)] motion-safe:transition-[transform,opacity] motion-safe:duration-500'
const SHEET_COUNT = 6
const NARROW_ROOT_PX = 500

type Side = -1 | 1

const placeSheets = (
  sheets: HTMLElement[],
  count: number,
  side: Side,
  box: DOMRect,
  step: number,
) => {
  sheets.forEach((sheet, position) => {
    const depth = position + 1
    const visible = depth <= count
    sheet.style.width = `${String(box.width)}px`
    sheet.style.height = `${String(box.height)}px`
    sheet.style.top = `${String(box.top)}px`
    sheet.style.left = `${String(box.left)}px`
    sheet.style.opacity = visible ? '1' : '0'
    sheet.style.transform = visible
      ? `translate(${String(side * depth * step)}px, ${String(depth * step * 0.4)}px)`
      : 'none'
  })
}

const makeSheets = (layer: HTMLElement) =>
  Array.from({ length: SHEET_COUNT }, () => {
    const sheet = document.createElement('span')
    sheet.className = SHEET_CLASS
    layer.prepend(sheet)
    return sheet
  })

const getVisibleItems = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('.stf__item')].filter(
    (item) => item.style.display !== 'none',
  )

export const getBookRect = (root: HTMLElement) => {
  const rects = getVisibleItems(root).map((item) => item.getBoundingClientRect())
  if (rects.length === 0) {
    return undefined
  }
  const left = Math.min(...rects.map((rect) => rect.left))
  const top = Math.min(...rects.map((rect) => rect.top))
  const right = Math.max(...rects.map((rect) => rect.right))
  const bottom = Math.max(...rects.map((rect) => rect.bottom))
  return new DOMRect(left, top, right - left, bottom - top)
}

export const createSampleSheets = (wrapper: Element, root: HTMLElement) => {
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.className = 'pointer-events-none absolute inset-0'
  const left = makeSheets(layer)
  const right = makeSheets(layer)
  wrapper.prepend(layer)
  return (position: number, maxPosition: number) => {
    const bookRect = getBookRect(root)
    const first = getVisibleItems(root)[0]
    if (!bookRect || !first) {
      return
    }
    const wrapperRect = wrapper.getBoundingClientRect()
    const page = first.getBoundingClientRect()
    const step = root.clientWidth < NARROW_ROOT_PX ? 2 : 3
    const top = page.top - wrapperRect.top
    const leftCount = Math.round(
      (maxPosition > 0 ? position / maxPosition : 0) * SHEET_COUNT,
    )
    placeSheets(
      left,
      leftCount,
      -1,
      new DOMRect(bookRect.left - wrapperRect.left, top, page.width, page.height),
      step,
    )
    placeSheets(
      right,
      SHEET_COUNT - leftCount,
      1,
      new DOMRect(
        bookRect.right - wrapperRect.left - page.width,
        top,
        page.width,
        page.height,
      ),
      step,
    )
  }
}

declare module 'page-flip/dist/js/page-flip.module.js' {
  export type PageFlipSettings = {
    width: number
    height: number
    size?: 'fixed' | 'stretch'
    minWidth?: number
    maxWidth?: number
    minHeight?: number
    maxHeight?: number
    startPage?: number
    drawShadow?: boolean
    flippingTime?: number
    usePortrait?: boolean
    autoSize?: boolean
    maxShadowOpacity?: number
    showCover?: boolean
    mobileScrollSupport?: boolean
    clickEventForward?: boolean
    useMouseEvents?: boolean
    swipeDistance?: number
    showPageCorners?: boolean
    disableFlipByClick?: boolean
  }

  export type PageFlipOrientation = 'portrait' | 'landscape'

  export type PageFlipState = 'user_fold' | 'fold_corner' | 'flipping' | 'read'

  export type PageFlipPoint = { x: number; y: number }

  export type PageFlipRender = {
    startAnimation: (frames: (() => void)[], duration: number, onEnd: () => void) => void
    convertToBook: (position: PageFlipPoint) => PageFlipPoint
    setBottomPage: (page: null) => void
    setFlippingPage: (page: null) => void
    clearShadow: () => void
    finishAnimation: () => void
  }

  export type PageFlipController = {
    showCorner: (position: PageFlipPoint) => void
    getCalculation: () => { getCorner: () => 'top' | 'bottom' } | null
    do: (position: PageFlipPoint) => void
    setState: (state: PageFlipState) => void
    reset: () => void
  }

  export type PageFlipPage = {
    setDensity: (density: 'soft' | 'hard') => void
  }

  export class PageFlip {
    constructor(element: HTMLElement, settings: PageFlipSettings)
    loadFromHTML(items: HTMLElement[]): void
    on(event: 'flip', callback: (event: { data: number }) => void): PageFlip
    on(
      event: 'changeOrientation',
      callback: (event: { data: PageFlipOrientation }) => void,
    ): PageFlip
    on(event: 'changeState', callback: (event: { data: PageFlipState }) => void): PageFlip
    flipNext(): void
    flipPrev(): void
    turnToNextPage(): void
    turnToPrevPage(): void
    turnToPage(page: number): void
    getCurrentPageIndex(): number
    getOrientation(): PageFlipOrientation
    getBoundsRect(): { width: number; height: number; pageWidth: number }
    getFlipController(): PageFlipController
    getRender(): PageFlipRender
    getState(): PageFlipState
    getPageCollection(): { getPages: () => PageFlipPage[] }
    getSettings(): PageFlipSettings & { showPageCorners: boolean }
    update(): void
    destroy(): void
  }
}

const pageCache = new Map<string, Promise<Document>>()

const loadDocument = (url: string) => {
  const cached = pageCache.get(url)
  if (cached) {
    return cached
  }
  const request = fetch(url)
    .then((response) => response.text())
    .then((html) => new DOMParser().parseFromString(html, 'text/html'))
    .catch((error: unknown) => {
      pageCache.delete(url)
      throw error
    })
  pageCache.set(url, request)
  return request
}

const applyDocument = (next: Document) => {
  document.title = next.title
  document.querySelectorAll<HTMLElement>('[data-swap]').forEach((current) => {
    const replacement = next.querySelector(`[data-swap="${current.dataset.swap ?? ''}"]`)
    if (replacement) {
      current.replaceWith(document.importNode(replacement, true))
    }
  })
}

const navigate = async (url: string, shouldPush: boolean) => {
  const next = await loadDocument(url)
  const update = () => {
    applyDocument(next)
    if (shouldPush) {
      history.pushState(null, '', url)
    }
  }
  const canAnimate =
    typeof document.startViewTransition === 'function' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (canAnimate) {
    await document.startViewTransition(update).finished
  } else {
    update()
  }
}

const getFilterLink = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLAnchorElement>('a[data-filter]') : null

document.addEventListener('click', (event) => {
  const link = getFilterLink(event.target)
  const isModified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
  if (!link || event.defaultPrevented || event.button !== 0 || isModified) {
    return
  }
  event.preventDefault()
  if (link.href !== location.href) {
    navigate(link.href, true).catch(() => {
      location.assign(link.href)
    })
  }
})

document.addEventListener('pointerover', (event) => {
  const link = getFilterLink(event.target)
  if (link) {
    loadDocument(link.href).catch(() => undefined)
  }
})

window.addEventListener('popstate', () => {
  navigate(location.href, false).catch(() => {
    location.reload()
  })
})

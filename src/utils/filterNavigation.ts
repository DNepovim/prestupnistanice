const showPending = (url: string) => {
  if (
    ![...document.querySelectorAll<HTMLAnchorElement>('a[data-filter]')].some(
      (link) => link.href === url,
    )
  ) {
    return
  }
  document
    .querySelectorAll<HTMLAnchorElement>('[data-swap="nav"] li a[data-filter]')
    .forEach((link) => {
      if (link.href === url) {
        link.setAttribute('aria-current', 'page')
      } else {
        link.removeAttribute('aria-current')
      }
    })
  document.querySelectorAll<HTMLElement>('[data-swap="list"]').forEach((list) => {
    list.setAttribute('aria-busy', 'true')
  })
}

const clearPending = () => {
  document.querySelectorAll<HTMLElement>('[data-swap="list"]').forEach((list) => {
    list.removeAttribute('aria-busy')
  })
}

document.addEventListener('astro:before-preparation', (event) => {
  showPending(event.to.href)
})
document.addEventListener('astro:after-swap', clearPending)
document.addEventListener('astro:page-load', clearPending)
window.addEventListener('pageshow', clearPending)

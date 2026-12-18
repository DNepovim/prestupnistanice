export const requireSite = (site: URL | undefined) => {
  if (site === undefined) {
    throw new Error('Expected "site" to be defined in astro.config.*')
  }
  return site
}

export const toAbsoluteUrl = (site: URL, path: string) => new URL(path, site).href

export const toIsoDate = (date: Date) => date.toISOString().slice(0, 10)

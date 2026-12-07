export const isLinkExternal = (url: string): boolean => {
  try {
    const siteOrigin = new URL(import.meta.env.SITE).origin
    const { protocol, origin } = new URL(url, siteOrigin)
    return protocol.startsWith('http') && origin !== siteOrigin
  } catch {
    return false
  }
}

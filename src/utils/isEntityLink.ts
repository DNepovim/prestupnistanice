import { routes } from '@/routes'

const ENTITY_PREFIXES = [routes.books.list(), routes.authors.list()]

const isUnderPrefix = (path: string, prefix: string) =>
  path.length > prefix.length && path.startsWith(`${prefix}/`)

export const isEntityLink = (href: string) =>
  ENTITY_PREFIXES.some((prefix) => isUnderPrefix(href, prefix))

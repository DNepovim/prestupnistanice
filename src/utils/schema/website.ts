import { PUBLISHER } from '@/consts'
import { routes } from '@/routes'
import { compact } from '@/utils/schema/compact'
import { getOrganizationRef } from '@/utils/schema/organization'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl } from '@/utils/schema/url'

export const getWebSiteId = (site: URL) =>
  `${toAbsoluteUrl(site, routes.homepage())}#website`

export const getWebSite = (site: URL): JsonLdNode =>
  compact({
    '@type': 'WebSite',
    '@id': getWebSiteId(site),
    url: toAbsoluteUrl(site, routes.homepage()),
    name: PUBLISHER.name,
    inLanguage: 'cs',
    publisher: getOrganizationRef(site),
  })

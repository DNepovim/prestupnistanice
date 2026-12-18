import { compact } from '@/utils/schema/compact'
import { getOrganizationRef } from '@/utils/schema/organization'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl } from '@/utils/schema/url'
import { getWebSiteId } from '@/utils/schema/website'

type WebPageInput = {
  site: URL
  path: string
  name: string
  description: string
  lang: string
}

export const getWebPage = ({
  site,
  path,
  name,
  description,
  lang,
}: WebPageInput): JsonLdNode => {
  const url = toAbsoluteUrl(site, path.replace(/(.)\/$/, '$1'))
  return compact({
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: lang,
    isPartOf: { '@id': getWebSiteId(site) },
    publisher: getOrganizationRef(site),
  })
}

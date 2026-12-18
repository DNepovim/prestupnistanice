import { CONTACT_EMAIL, PUBLISHER, SHOP_EMAIL } from '@/consts'
import { routes } from '@/routes'
import { compact } from '@/utils/schema/compact'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl } from '@/utils/schema/url'

const getOrganizationId = (site: URL) =>
  `${toAbsoluteUrl(site, routes.homepage())}#organization`

export const getOrganizationRef = (site: URL): JsonLdNode => ({
  '@id': getOrganizationId(site),
})

export const getOrganization = (site: URL): JsonLdNode =>
  compact({
    '@type': 'Organization',
    '@id': getOrganizationId(site),
    name: PUBLISHER.name,
    url: toAbsoluteUrl(site, routes.homepage()),
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(site, PUBLISHER.logoPath),
    },
    identifier: {
      '@type': 'PropertyValue',
      propertyID: 'IČO',
      value: PUBLISHER.ico,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: PUBLISHER.streetAddress,
      addressLocality: PUBLISHER.addressLocality,
      postalCode: PUBLISHER.postalCode,
      addressCountry: PUBLISHER.addressCountry,
    },
    email: CONTACT_EMAIL,
    contactPoint: [
      { '@type': 'ContactPoint', contactType: 'general', email: CONTACT_EMAIL },
      { '@type': 'ContactPoint', contactType: 'sales', email: SHOP_EMAIL },
    ],
    sameAs: [...PUBLISHER.sameAs],
  })

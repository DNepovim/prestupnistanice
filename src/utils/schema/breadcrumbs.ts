import { PUBLISHER } from '@/consts'
import { routes } from '@/routes'
import { compact } from '@/utils/schema/compact'
import type { JsonLdNode } from '@/utils/schema/types'
import { toAbsoluteUrl } from '@/utils/schema/url'

type Breadcrumb = {
  name: string
  path: string
}

export const getBreadcrumbs = (site: URL, trail: readonly Breadcrumb[]): JsonLdNode =>
  compact({
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: PUBLISHER.name, path: routes.homepage() }, ...trail].map(
      ({ name, path }, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: toAbsoluteUrl(site, path),
      }),
    ),
  })

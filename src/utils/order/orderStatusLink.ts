import { routes } from '@/routes'
import { linkHtml, paragraphRow, subheadingRow } from '@/utils/email/archRows'

type StatusLinkSection = {
  html: string
  text: string
}

const TITLE = 'Stav objednávky'
const LABEL = 'Zobrazit stav objednávky'

const buildStatusUrl = (siteUrl: string, token: string) =>
  `${siteUrl.replace(/\/$/, '')}${routes.orderStatus(token)}`

export const buildStatusLinkSection = (
  siteUrl: string,
  token: string | undefined,
): StatusLinkSection[] => {
  if (token === undefined || token === '') {
    return []
  }
  const url = buildStatusUrl(siteUrl, token)
  return [
    {
      html: [subheadingRow(TITLE), paragraphRow(linkHtml(url, LABEL))].join('\n'),
      text: `${TITLE.toUpperCase()}\n${LABEL}: ${url}`,
    },
  ]
}

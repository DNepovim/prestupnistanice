import { CONTACT_EMAIL } from '@/consts'
import {
  boxRow,
  eyebrowRow,
  headingRow,
  paragraphRow,
  renderArchEmail,
} from '@/utils/email/archRows'
import { escapeHtml } from '@/utils/email/escapeHtml'
import { STATUS_MESSAGES, type NotifiableStatus } from '@/utils/order/notion/properties'
import { buildStatusLinkSection } from '@/utils/order/orderStatusLink'
import { tp } from '@/utils/tp'

type StatusEmailInput = {
  orderNumber: string
  status: NotifiableStatus
  siteUrl: string
  token?: string
}

export const renderOrderStatusEmail = ({
  orderNumber,
  status,
  siteUrl,
  token,
}: StatusEmailInput) => {
  const { title, sentence } = STATUS_MESSAGES[status]
  const greeting = 'Dobrý den,'
  const message = tp(sentence)
  const numberBox = boxRow(
    `<span style="font-size: 12px; line-height: 16px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: bold">Číslo objednávky</span><br /><span style="font-family: Georgia, 'Times New Roman', serif; font-size: 30px; line-height: 38px; font-weight: bold">${escapeHtml(orderNumber)}</span>`,
  )
  const statusLink = buildStatusLinkSection(siteUrl, token)
  const subject = `Přestupní stanice: objednávka ${orderNumber}, ${title.toLowerCase()}`
  const content = [
    eyebrowRow('Stav objednávky'),
    headingRow(tp(title)),
    paragraphRow(`${escapeHtml(greeting)}<br /><br />${escapeHtml(message)}`, 22),
    numberBox,
    ...statusLink.map(({ html }) => html),
    '<tr><td style="padding: 0 0 28px 0; font-size: 0; line-height: 0">&nbsp;</td></tr>',
  ].join('\n')
  return {
    subject,
    html: renderArchEmail({
      title: subject,
      preheader: message,
      content,
      siteUrl: siteUrl.replace(/\/$/, ''),
    }),
    text: [
      tp(title),
      `${greeting}\n\n${message}`,
      `Číslo objednávky: ${orderNumber}`,
      ...statusLink.map(({ text }) => text),
      `Přestupní stanice, nakladatelství\n${CONTACT_EMAIL}`,
    ].join('\n\n'),
  }
}

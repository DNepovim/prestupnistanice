import { PICKUP_LOCATIONS, type PickupId } from '@/configs/shipping'
import { CONTACT_EMAIL } from '@/consts'
import {
  boxRow,
  eyebrowRow,
  headingRow,
  paragraphRow,
  renderArchEmail,
} from '@/utils/email/archRows'
import { escapeHtml } from '@/utils/email/escapeHtml'
import type { NotifiableStatus } from '@/utils/order/notion/properties'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import { tp } from '@/utils/tp'

type RenderedEmail = {
  subject: string
  html: string
  text: string
}

type Fact = {
  label: string
  value: string
}

type NewOrderInput = {
  placed: PlacedOrder
  pickupId: PickupId
  siteUrl: string
}

type StatusInput = {
  orderNumber: string
  status: NotifiableStatus
  pickupId: PickupId
  siteUrl: string
}

const LABEL_STYLE =
  'font-size: 12px; line-height: 16px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: bold'

const SPACER =
  '<tr><td style="padding: 0 0 28px 0; font-size: 0; line-height: 0">&nbsp;</td></tr>'

const factHtml = ({ label, value }: Fact) =>
  `<span style="${LABEL_STYLE}">${escapeHtml(label)}</span><br />${escapeHtml(value)}`

const factText = ({ label, value }: Fact) => `${label}: ${value}`

const renderManagerEmail = ({
  subject,
  eyebrow,
  heading,
  intro,
  facts,
  itemLines,
  siteUrl,
}: {
  subject: string
  eyebrow: string
  heading: string
  intro: string
  facts: Fact[]
  itemLines: string[]
  siteUrl: string
}): RenderedEmail => {
  const introText = tp(intro)
  const itemsFact: Fact[] =
    itemLines.length === 0 ? [] : [{ label: 'Položky', value: itemLines.join('\n') }]
  const allFacts = [...facts, ...itemsFact]
  const factsHtml = allFacts
    .map(({ label, value }) => factHtml({ label, value }).replaceAll('\n', '<br />'))
    .join('<br /><br />')
  const content = [
    eyebrowRow(eyebrow),
    headingRow(tp(heading)),
    paragraphRow(escapeHtml(introText), 22),
    boxRow(factsHtml),
    SPACER,
  ].join('\n')
  return {
    subject,
    html: renderArchEmail({
      title: subject,
      preheader: introText,
      content,
      siteUrl: siteUrl.replace(/\/$/, ''),
    }),
    text: [
      tp(heading),
      introText,
      ...allFacts.map(factText),
      `Přestupní stanice, nakladatelství\n${CONTACT_EMAIL}`,
    ].join('\n\n'),
  }
}

export const renderPickupManagerNewOrderEmail = ({
  placed,
  pickupId,
  siteUrl,
}: NewOrderInput): RenderedEmail => {
  const { customer } = placed.request
  const place = PICKUP_LOCATIONS[pickupId]
  const subject = `Přestupní stanice: nová objednávka ${placed.orderNumber}, ${place}`
  return renderManagerEmail({
    subject,
    eyebrow: 'Osobní převzetí',
    heading: `Nová objednávka pro ${place}`,
    intro: 'Zákazník si objednávku vyzvedne u vás. Chystejte prosím níže uvedené knihy.',
    facts: [
      { label: 'Číslo objednávky', value: placed.orderNumber },
      { label: 'Stav', value: 'Nová' },
      {
        label: 'Zákazník',
        value: `${customer.firstname.trim()} ${customer.surname.trim()}`.trim(),
      },
      { label: 'Platba', value: placed.summary.payment.name },
    ],
    itemLines: placed.summary.items.map(
      ({ title, count }) => `${title}, ${String(count)} ks`,
    ),
    siteUrl,
  })
}

export const renderPickupManagerStatusEmail = ({
  orderNumber,
  status,
  pickupId,
  siteUrl,
}: StatusInput): RenderedEmail => {
  const place = PICKUP_LOCATIONS[pickupId]
  const subject = `Přestupní stanice: objednávka ${orderNumber}, stav ${status.toLowerCase()}`
  return renderManagerEmail({
    subject,
    eyebrow: 'Osobní převzetí',
    heading: `Změna stavu objednávky, ${place}`,
    intro: `Stav objednávky ${orderNumber} je nyní ${status.toLowerCase()}.`,
    facts: [
      { label: 'Číslo objednávky', value: orderNumber },
      { label: 'Nový stav', value: status },
    ],
    itemLines: [],
    siteUrl,
  })
}

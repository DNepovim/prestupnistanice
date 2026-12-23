import type { PaymentId } from '@/configs/shipping'
import { BANK_ACCOUNT, BILLING, SHOP_EMAIL } from '@/consts'
import { routes } from '@/routes'
import {
  boxRow,
  eyebrowRow,
  headingRow,
  itemTableRow,
  linkHtml,
  paragraphRow,
  renderArchEmail,
  subheadingRow,
  summaryTableRow,
  tableRow,
} from '@/utils/email/archRows'
import { escapeHtml } from '@/utils/email/escapeHtml'
import {
  buildOrderEmailModel,
  plainPrice,
  type EmailFact,
  type OrderEmailModel,
} from '@/utils/order/orderEmailModel'
import { getVariableSymbol } from '@/utils/order/orderNumber'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import { buildStatusLinkSection } from '@/utils/order/orderStatusLink'
import { tp } from '@/utils/tp'

type RenderedEmail = {
  subject: string
  html: string
  text: string
}

type Section = {
  html: string
  text: string
}

const PAYMENT_DUE_DAYS = 14

const getReferenceLine = (orderNumber: string) => {
  const variableSymbol = getVariableSymbol(orderNumber)
  return variableSymbol === undefined
    ? `Jako zprávu pro příjemce uveďte číslo objednávky ${orderNumber}.`
    : `Jako variabilní symbol uveďte ${variableSymbol}, do zprávy pro příjemce číslo objednávky ${orderNumber}.`
}

const PAYMENT_STEPS = {
  prevodem: (model) => [
    `Zaplaťte prosím ${model.total} převodem na účet ${BANK_ACCOUNT}.`,
    getReferenceLine(model.orderNumber),
    `Splatnost je do ${String(PAYMENT_DUE_DAYS)} dnů od odeslání objednávky. Zásilku odešleme po připsání platby na náš účet.`,
  ],
  dobirkou: (model) => [
    `Nic neplaťte předem. Celou částku ${model.total} (včetně poplatku za dobírku ${model.paymentPrice}) zaplatíte při převzetí zásilky.`,
  ],
  hotovost: (model) => [
    `Nic neplaťte předem. Částku ${model.total} zaplatíte hotově při osobním převzetí.`,
    'Ozveme se vám s termínem a místem převzetí.',
  ],
} as const satisfies Record<PaymentId, (model: OrderEmailModel) => string[]>

const NEXT_STEPS = {
  prevodem: ['Zásilku odešleme nejpozději do pěti pracovních dnů od připsání platby.'],
  dobirkou: ['Zásilku odešleme nejpozději do pěti pracovních dnů od přijetí objednávky.'],
  hotovost: ['O termínu a místě převzetí vás budeme předem informovat, ozveme se vám.'],
} as const satisfies Record<PaymentId, string[]>

const CANCELLATION_STEP = `Objednávku můžete stornovat e-mailem na ${SHOP_EMAIL} do jedné hodiny od jejího odeslání.`

const lines = (values: readonly string[]) => values.map((value) => tp(value))

const htmlLines = (values: readonly string[]) =>
  values.map((value) => escapeHtml(value)).join('<br /><br />')

const factHtml = ({ label, value }: EmailFact) =>
  `<strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}`

const factText = ({ label, value }: EmailFact) => `${label}: ${value}`

const factsSection = (title: string, facts: readonly EmailFact[]): Section[] =>
  facts.length === 0
    ? []
    : [
        {
          html: [
            subheadingRow(tp(title)),
            paragraphRow(facts.map(factHtml).join('<br />')),
          ].join('\n'),
          text: [title.toUpperCase(), ...facts.map(factText)].join('\n'),
        },
      ]

const linesSection = (title: string, values: readonly string[]): Section[] =>
  values.length === 0
    ? []
    : [
        {
          html: [subheadingRow(tp(title)), paragraphRow(htmlLines(values))].join('\n'),
          text: [title.toUpperCase(), ...values].join('\n\n'),
        },
      ]

const authorSuffix = (author: string) => (author === '' ? '' : ` (${author})`)

const itemsSection = (model: OrderEmailModel): Section => {
  const itemRows = model.items.map((item) =>
    itemTableRow(
      item.coverUrl,
      item.title,
      `<strong>${escapeHtml(item.title)}</strong>${
        item.author === '' ? '' : `<br />${escapeHtml(item.author)}`
      }<br />${String(item.count)} × ${escapeHtml(item.unitPrice)}`,
      escapeHtml(item.total),
    ),
  )
  const summaryRows = [
    summaryTableRow({ label: 'Knihy', value: model.booksTotal }),
    summaryTableRow({
      label: `Doprava (${escapeHtml(model.deliveryName)})`,
      value: model.deliveryPrice,
    }),
    summaryTableRow({
      label: `Platba (${escapeHtml(model.paymentName)})`,
      value: model.paymentPrice,
    }),
    summaryTableRow({ label: 'Celkem', value: model.total, isStrong: true }),
  ]
  return {
    html: [
      subheadingRow('Objednané knihy'),
      tableRow(itemRows.join('\n'), 10),
      tableRow(summaryRows.join('\n'), 0),
    ].join('\n'),
    text: [
      'OBJEDNANÉ KNIHY',
      ...model.items.map(
        (item) =>
          `${item.title}${authorSuffix(item.author)}: ${String(item.count)} × ${item.unitPrice} = ${item.total}`,
      ),
      '',
      `Knihy: ${model.booksTotal}`,
      `Doprava (${model.deliveryName}): ${model.deliveryPrice}`,
      `Platba (${model.paymentName}): ${model.paymentPrice}`,
      `Celkem: ${model.total}`,
    ].join('\n'),
  }
}

const deliverySection = (model: OrderEmailModel): Section[] =>
  factsSection('Doprava', [
    { label: 'Způsob', value: model.deliveryName },
    ...(model.handover === ''
      ? []
      : [{ label: model.handoverLabel, value: model.handover }]),
  ])

const paymentSection = (model: OrderEmailModel): Section => {
  const steps = lines(PAYMENT_STEPS[model.paymentId](model))
  return {
    html: [subheadingRow('Platba'), boxRow(htmlLines(steps))].join('\n'),
    text: ['PLATBA', steps.join('\n\n')].join('\n'),
  }
}

const noteSection = (model: OrderEmailModel, title: string): Section[] =>
  model.note === ''
    ? []
    : [
        {
          html: [
            subheadingRow(title),
            paragraphRow(escapeHtml(model.note).replaceAll('\n', '<br />')),
          ].join('\n'),
          text: [title.toUpperCase(), model.note].join('\n'),
        },
      ]

const orderNumberBox = (model: OrderEmailModel): Section => ({
  html: boxRow(
    `<span style="font-size: 12px; line-height: 16px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: bold">Číslo objednávky</span><br /><span style="font-family: Georgia, 'Times New Roman', serif; font-size: 30px; line-height: 38px; font-weight: bold">${escapeHtml(model.orderNumber)}</span>`,
  ),
  text: `Číslo objednávky: ${model.orderNumber}`,
})

type Assembly = {
  siteUrl: string
  subject: string
  preheader: string
  eyebrow: string
  title: string
  sections: readonly Section[]
}

const SPACER_ROW =
  '<tr><td style="padding: 0 0 28px 0; font-size: 0; line-height: 0">&nbsp;</td></tr>'

const SELLER_TEXT = `Přestupní stanice, nakladatelství\n${BILLING.name}, ${BILLING.street}, ${BILLING.city}, IČO ${BILLING.ico}\n${SHOP_EMAIL}`

const assemble = ({
  siteUrl,
  subject,
  preheader,
  eyebrow,
  title,
  sections,
}: Assembly): RenderedEmail => {
  const content = [
    eyebrowRow(eyebrow),
    headingRow(title),
    ...sections.map((section) => section.html),
    SPACER_ROW,
  ].join('\n')
  return {
    subject,
    html: renderArchEmail({
      title: subject,
      preheader,
      content,
      siteUrl: siteUrl.replace(/\/$/, ''),
    }),
    text: [title, ...sections.map((section) => section.text), SELLER_TEXT].join('\n\n'),
  }
}

export const renderOrderEmail = (placed: PlacedOrder, siteUrl: string): RenderedEmail => {
  const model = buildOrderEmailModel(placed, siteUrl)
  const termsUrl = `${siteUrl.replace(/\/$/, '')}${routes.terms()}`
  const greeting = 'Dobrý den,'
  const intro = tp(
    'Děkujeme za vaši objednávku. Přijali jsme ji a brzy ji začneme vyřizovat. Shrnutí najdete níže.',
  )
  const nextSteps = lines([...NEXT_STEPS[model.paymentId], CANCELLATION_STEP])
  const sections: Section[] = [
    {
      html: paragraphRow(`${escapeHtml(greeting)}<br /><br />${escapeHtml(intro)}`, 22),
      text: `${greeting}\n\n${intro}`,
    },
    orderNumberBox(model),
    itemsSection(model),
    ...deliverySection(model),
    paymentSection(model),
    ...factsSection('Fakturační údaje', model.invoiceFacts),
    ...noteSection(model, 'Vaše poznámka'),
    ...linesSection('Co bude dál', nextSteps),
    ...buildStatusLinkSection(siteUrl, placed.token),
  ]
  const closing = tp(
    `Máte dotaz k objednávce? Napište nám na ${SHOP_EMAIL} a uveďte číslo objednávky.`,
  )
  const mailLink = linkHtml(`mailto:${SHOP_EMAIL}`, SHOP_EMAIL)
  const closingSection: Section = {
    html: paragraphRow(
      `${escapeHtml(closing).replace(SHOP_EMAIL, mailLink)}<br /><br />${linkHtml(termsUrl, 'Obchodní podmínky')}`,
      30,
    ),
    text: `${closing}\n\nObchodní podmínky: ${termsUrl}`,
  }
  return assemble({
    siteUrl,
    subject: `Přestupní stanice: objednávka ${model.orderNumber} přijata`,
    preheader: tp(
      `Přijali jsme vaši objednávku ${model.orderNumber}, celkem ${model.total}.`,
    ),
    eyebrow: 'Objednávka přijata',
    title: tp('Děkujeme za objednávku'),
    sections: [...sections, closingSection],
  })
}

export const renderOrderNotice = (
  placed: PlacedOrder,
  siteUrl: string,
  notionUrl?: string,
): RenderedEmail => {
  const model = buildOrderEmailModel(placed, siteUrl)
  const contact: EmailFact[] = [
    { label: 'Jméno', value: model.fullName },
    { label: 'E-mail', value: model.email },
    ...(model.phone === '' ? [] : [{ label: 'Telefon', value: model.phone }]),
  ]
  const notionFacts: EmailFact[] =
    notionUrl === undefined ? [] : [{ label: 'Objednávka v Notionu', value: notionUrl }]
  const sections: Section[] = [
    ...factsSection('Zákazník', contact),
    itemsSection(model),
    ...deliverySection(model),
    ...factsSection('Platba', [{ label: 'Způsob', value: model.paymentName }]),
    ...factsSection('Fakturační údaje', model.invoiceFacts),
    ...noteSection(model, 'Poznámka zákazníka'),
    ...factsSection('Notion', notionFacts),
  ]
  return assemble({
    siteUrl,
    subject: `Nová objednávka ${model.orderNumber}, ${plainPrice(model.totalAmount)}, ${model.paymentName}`,
    preheader: `${model.fullName}, ${model.total}`,
    eyebrow: 'Nová objednávka',
    title: model.orderNumber,
    sections,
  })
}

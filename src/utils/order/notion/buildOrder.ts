import { PICKUP_LOCATIONS } from '@/configs/shipping'
import { formatPrice } from '@/utils/formatPrice'
import { chunkText, richText, type RichTextPart } from '@/utils/notion/richText'
import {
  DELIVERY_LABELS,
  ORDER_PROPERTIES,
  ORDER_STATUS_NEW,
  PAYMENT_LABELS,
} from '@/utils/order/notion/properties'
import type { PlacedOrder } from '@/utils/order/orderSchema'

type Block = Record<string, unknown>

const MAX_BLOCK_CHILDREN = 100

const timeFormat = new Intl.DateTimeFormat('cs-CZ', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Prague',
})

const textProperty = (value: string) =>
  value.trim() === '' ? undefined : { rich_text: richText(value.trim()) }

const optionalProperties = (entries: Record<string, object | undefined>) =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined))

export const getAddress = ({ customer }: PlacedOrder['request']) =>
  customer.street.trim() === ''
    ? ''
    : [
        customer.street.trim(),
        `${customer.postcode.trim()} ${customer.city.trim()}`.trim(),
      ]
        .filter((part) => part !== '')
        .join(', ')

export const getHandover = ({ request }: PlacedOrder) => {
  if (request.delivery === 'osobni-prevzeti') {
    return request.pickupLocation === null ? '' : PICKUP_LOCATIONS[request.pickupLocation]
  }
  const point = request.balikovnaPoint
  return request.delivery === 'balikovna' && point !== null
    ? [point.name, point.address]
        .filter((part) => part !== undefined && part !== '')
        .join(', ')
    : ''
}

export const hasCompany = ({ customer }: PlacedOrder['request']) =>
  customer.needsInvoice && customer.isCompany

export const buildOrderProperties = (order: PlacedOrder, token: string) => {
  const { request, summary, orderNumber } = order
  const { customer } = request
  const company = hasCompany(request)
  return {
    [ORDER_PROPERTIES.number]: { title: richText(orderNumber) },
    [ORDER_PROPERTIES.status]: { status: { name: ORDER_STATUS_NEW } },
    [ORDER_PROPERTIES.name]: {
      rich_text: richText(
        `${customer.firstname.trim()} ${customer.surname.trim()}`.trim(),
      ),
    },
    [ORDER_PROPERTIES.email]: { email: customer.email.trim() },
    [ORDER_PROPERTIES.delivery]: { select: { name: DELIVERY_LABELS[request.delivery] } },
    [ORDER_PROPERTIES.payment]: { select: { name: PAYMENT_LABELS[request.payment] } },
    [ORDER_PROPERTIES.total]: { number: summary.total },
    [ORDER_PROPERTIES.booksTotal]: { number: summary.booksTotal },
    [ORDER_PROPERTIES.invoice]: { checkbox: customer.needsInvoice },
    [ORDER_PROPERTIES.newsletter]: { checkbox: customer.newsletter },
    [ORDER_PROPERTIES.key]: { rich_text: richText(request.idempotencyKey) },
    [ORDER_PROPERTIES.token]: { rich_text: richText(token) },
    ...optionalProperties({
      [ORDER_PROPERTIES.phone]:
        customer.phone.trim() === ''
          ? undefined
          : { phone_number: customer.phone.trim() },
      [ORDER_PROPERTIES.handover]: textProperty(getHandover(order)),
      [ORDER_PROPERTIES.company]: company
        ? textProperty(customer.companyName)
        : undefined,
      [ORDER_PROPERTIES.ico]: company ? textProperty(customer.ico) : undefined,
      [ORDER_PROPERTIES.dic]: company ? textProperty(customer.dic) : undefined,
      [ORDER_PROPERTIES.address]: textProperty(getAddress(request)),
      [ORDER_PROPERTIES.note]: textProperty(customer.note),
    }),
  }
}

const heading = (content: string): Block => ({
  object: 'block',
  type: 'heading_2',
  heading_2: { rich_text: richText(content) },
})

const bullet = (parts: RichTextPart[]): Block => ({
  object: 'block',
  type: 'bulleted_list_item',
  bulleted_list_item: { rich_text: parts },
})

const paragraph = (parts: RichTextPart[]): Block => ({
  object: 'block',
  type: 'paragraph',
  paragraph: { rich_text: parts },
})

const textBlocks = (value: string): Block[] =>
  chunkText(value.trim()).map((chunk) => paragraph(richText(chunk)))

const section = (title: string, blocks: Block[]): Block[] =>
  blocks.length === 0 ? [] : [heading(title), ...blocks]

const getLineSummary = ({
  count,
  unitPrice,
  total,
}: PlacedOrder['summary']['items'][number]) =>
  `${String(count)} × ${formatPrice(unitPrice)} = ${formatPrice(total)}`

const buildItemBlocks = ({ summary }: PlacedOrder) =>
  summary.items.map((item) => {
    const author = item.author === '' ? '' : ` (${item.author})`
    return bullet(richText(`${item.title}${author}: ${getLineSummary(item)}`))
  })

const buildBreakdownBlocks = ({ summary }: PlacedOrder) =>
  [
    `Knihy: ${formatPrice(summary.booksTotal)}`,
    `Doprava (${summary.delivery.name}): ${formatPrice(summary.delivery.price)}`,
    `Platba (${summary.payment.name}): ${formatPrice(summary.payment.price)}`,
    `Celkem: ${formatPrice(summary.total)}`,
  ].map((line) => bullet(richText(line)))

const buildDeliveryBlocks = (order: PlacedOrder) => {
  const { request } = order
  const { customer } = request
  const point = request.balikovnaPoint
  const handover = getHandover(order)
  const address = getAddress(request)
  const detailUrl = request.delivery === 'balikovna' ? point?.detailUrl : undefined
  return [
    ...textBlocks(`${customer.firstname.trim()} ${customer.surname.trim()}`),
    ...(handover === ''
      ? []
      : [paragraph([...richText('Místo převzetí: '), ...richText(handover, detailUrl)])]),
    ...(address === '' ? [] : textBlocks(`Adresa: ${address}`)),
  ]
}

const buildInvoiceBlocks = (order: PlacedOrder) => {
  const { customer } = order.request
  return customer.needsInvoice
    ? [
        customer.isCompany ? `Firma: ${customer.companyName.trim()}` : '',
        customer.isCompany && customer.ico.trim() !== ''
          ? `IČO: ${customer.ico.trim()}`
          : '',
        customer.isCompany && customer.dic.trim() !== ''
          ? `DIČ: ${customer.dic.trim()}`
          : '',
        `Jméno: ${customer.firstname.trim()} ${customer.surname.trim()}`,
        getAddress(order.request) === '' ? '' : `Adresa: ${getAddress(order.request)}`,
      ]
        .filter((line) => line !== '')
        .flatMap(textBlocks)
    : []
}

const buildConsentBlocks = ({ request }: PlacedOrder, receivedAt: Date) => {
  const received = timeFormat.format(receivedAt)
  return [
    request.customer.consentTerms
      ? bullet(richText(`Obchodní podmínky: souhlas udělen ${received}`))
      : undefined,
    request.customer.consentPrivacy
      ? bullet(richText(`Zpracování osobních údajů: souhlas udělen ${received}`))
      : undefined,
    bullet(
      richText(
        request.customer.newsletter
          ? `Souhlas se zasíláním novinek: ano (udělen ${received})`
          : `Souhlas se zasíláním novinek: ne (${received})`,
      ),
    ),
  ].filter((block) => block !== undefined)
}

export const buildOrderBlocks = (order: PlacedOrder, receivedAt: Date): Block[] => [
  ...section('Položky', buildItemBlocks(order)),
  ...section('Rozpis', buildBreakdownBlocks(order)),
  ...section('Doručení', buildDeliveryBlocks(order)),
  ...section('Fakturační údaje', buildInvoiceBlocks(order)),
  ...section('Poznámka zákazníka', textBlocks(order.request.customer.note)),
  ...section('Souhlasy', buildConsentBlocks(order, receivedAt)),
]

export const splitBlocks = (blocks: readonly Block[]): Block[][] =>
  Array.from({ length: Math.ceil(blocks.length / MAX_BLOCK_CHILDREN) }, (_, index) =>
    blocks.slice(index * MAX_BLOCK_CHILDREN, (index + 1) * MAX_BLOCK_CHILDREN),
  )

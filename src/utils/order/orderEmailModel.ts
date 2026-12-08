import type { PaymentId } from '@/configs/shipping'
import { formatPrice } from '@/utils/formatPrice'
import { getAddress, getHandover, hasCompany } from '@/utils/order/notion/buildOrder'
import type { PlacedOrder } from '@/utils/order/orderSchema'

export type EmailItem = {
  title: string
  author: string
  count: number
  unitPrice: string
  total: string
  coverUrl: string | undefined
}

export type EmailFact = {
  label: string
  value: string
}

export type OrderEmailModel = {
  orderNumber: string
  firstname: string
  fullName: string
  email: string
  phone: string
  note: string
  items: EmailItem[]
  booksTotal: string
  deliveryName: string
  deliveryPrice: string
  handoverLabel: string
  handover: string
  paymentName: string
  paymentPrice: string
  total: string
  totalAmount: number
  paymentId: PaymentId
  invoiceFacts: EmailFact[]
}

const NON_BREAKING_SPACE = String.fromCodePoint(0xa0)

export const plainPrice = (price: number) =>
  formatPrice(price).replaceAll(NON_BREAKING_SPACE, ' ')

const feePrice = (price: number) => (price === 0 ? 'zdarma' : plainPrice(price))

const toAbsoluteUrl = (siteUrl: string, source: string) =>
  source === ''
    ? undefined
    : /^https?:\/\//.test(source)
      ? source
      : `${siteUrl.replace(/\/$/, '')}${source.startsWith('/') ? '' : '/'}${source}`

const optionalFact = (label: string, value: string): EmailFact[] =>
  value.trim() === '' ? [] : [{ label, value: value.trim() }]

const getInvoiceFacts = (placed: PlacedOrder): EmailFact[] => {
  const { customer } = placed.request
  if (!customer.needsInvoice) {
    return []
  }
  const company = hasCompany(placed.request)
  return [
    ...(company ? optionalFact('Firma', customer.companyName) : []),
    ...(company ? optionalFact('IČO', customer.ico) : []),
    ...(company ? optionalFact('DIČ', customer.dic) : []),
    ...optionalFact('Jméno', company ? '' : `${customer.firstname} ${customer.surname}`),
    ...optionalFact('Adresa', getAddress(placed.request)),
  ]
}

const getHandoverLabel = (placed: PlacedOrder) =>
  placed.request.delivery === 'balikovna-adresa' ? 'Doručení na adresu' : 'Místo převzetí'

const getHandoverValue = (placed: PlacedOrder) =>
  placed.request.delivery === 'balikovna-adresa'
    ? [
        `${placed.request.customer.firstname} ${placed.request.customer.surname}`.trim(),
        getAddress(placed.request),
      ]
        .filter((part) => part !== '')
        .join(', ')
    : getHandover(placed)

export const buildOrderEmailModel = (
  placed: PlacedOrder,
  siteUrl: string,
): OrderEmailModel => {
  const { summary, request } = placed
  const { customer } = request
  return {
    orderNumber: placed.orderNumber,
    firstname: customer.firstname.trim(),
    fullName: `${customer.firstname.trim()} ${customer.surname.trim()}`.trim(),
    email: customer.email.trim(),
    phone: customer.phone.trim(),
    note: customer.note.trim(),
    items: summary.items.map((item) => ({
      title: item.title,
      author: item.author,
      count: item.count,
      unitPrice: plainPrice(item.unitPrice),
      total: plainPrice(item.total),
      coverUrl: toAbsoluteUrl(siteUrl, item.cover),
    })),
    booksTotal: plainPrice(summary.booksTotal),
    deliveryName: summary.delivery.name,
    deliveryPrice: feePrice(summary.delivery.price),
    handoverLabel: getHandoverLabel(placed),
    handover: getHandoverValue(placed),
    paymentName: summary.payment.name,
    paymentPrice: feePrice(summary.payment.price),
    total: plainPrice(summary.total),
    totalAmount: summary.total,
    paymentId: summary.payment.id,
    invoiceFacts: getInvoiceFacts(placed),
  }
}

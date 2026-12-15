import { z } from 'astro/zod'

import { readRichText, readTitle } from '@/utils/notion/query'
import {
  DELIVERY_LABELS,
  ITEM_PROPERTIES,
  ORDER_PROPERTIES,
  STATUS_MESSAGES,
  type NotifiableStatus,
} from '@/utils/order/notion/properties'

type NotionRow = {
  id: string
  properties: Record<string, unknown>
}

export type OrderStatusItem = {
  title: string
  count: number
  unitPrice: number
}

export type OrderStatusView = {
  orderNumber: string
  statusTitle: string
  statusSentence: string
  items: OrderStatusItem[]
  total: number
  delivery: string
  payment: string
  handover: string
}

const ADDRESS_DELIVERY = DELIVERY_LABELS['balikovna-adresa']
const ADDRESS_HANDOVER = 'Doručení Balíkovnou na vaši adresu'

const STATUS_NEW_MESSAGE = {
  title: 'Objednávka přijata',
  sentence: 'Objednávku jsme přijali a brzy ji začneme vyřizovat.',
}

const STATUS_FALLBACK_MESSAGE = {
  title: 'Objednávku vyřizujeme',
  sentence: 'Objednávku vyřizujeme. S dotazy se na nás klidně obraťte.',
}

const selectSchema = z.object({ select: z.object({ name: z.string() }).nullable() })
const statusSchema = z.object({ status: z.object({ name: z.string() }).nullable() })
const numberSchema = z.object({ number: z.number().nullable() })

const readSelect = (row: NotionRow, name: string) =>
  selectSchema.safeParse(row.properties[name]).data?.select?.name ?? ''

const readStatus = (row: NotionRow, name: string) =>
  statusSchema.safeParse(row.properties[name]).data?.status?.name ?? ''

const readNumber = (row: NotionRow, name: string) =>
  numberSchema.safeParse(row.properties[name]).data?.number ?? 0

const isNotifiable = (status: string): status is NotifiableStatus =>
  Object.hasOwn(STATUS_MESSAGES, status)

const getStatusMessage = (status: string) =>
  status === 'Nová'
    ? STATUS_NEW_MESSAGE
    : isNotifiable(status)
      ? STATUS_MESSAGES[status]
      : STATUS_FALLBACK_MESSAGE

const stripOrderPrefix = (orderNumber: string, title: string) =>
  title.startsWith(`${orderNumber} · `) ? title.slice(orderNumber.length + 3) : title

const mapItem = (orderNumber: string, row: NotionRow): OrderStatusItem => ({
  title: stripOrderPrefix(orderNumber, readTitle(row, ITEM_PROPERTIES.title)),
  count: readNumber(row, ITEM_PROPERTIES.count),
  unitPrice: readNumber(row, ITEM_PROPERTIES.unitPrice),
})

export const buildOrderStatusView = (
  order: NotionRow,
  itemRows: readonly NotionRow[],
): OrderStatusView => {
  const orderNumber = readTitle(order, ORDER_PROPERTIES.number)
  const delivery = readSelect(order, ORDER_PROPERTIES.delivery)
  const message = getStatusMessage(readStatus(order, ORDER_PROPERTIES.status))
  return {
    orderNumber,
    statusTitle: message.title,
    statusSentence: message.sentence,
    items: itemRows.map((row) => mapItem(orderNumber, row)),
    total: readNumber(order, ORDER_PROPERTIES.total),
    delivery,
    payment: readSelect(order, ORDER_PROPERTIES.payment),
    handover:
      delivery === ADDRESS_DELIVERY
        ? ADDRESS_HANDOVER
        : readRichText(order, ORDER_PROPERTIES.handover),
  }
}

import { isOneOf } from 'narrowland'

import type { FailureAlert } from '@/utils/alert/failureEmail'
import type { TransactionalResult } from '@/utils/email/resendTransactional'
import { emailSchema } from '@/utils/newsletter/emailSchema'
import {
  DELIVERY_LABELS,
  NOTIFIABLE_STATUSES,
  STATUS_KEYS,
  type NotifiableStatus,
} from '@/utils/order/notion/properties'
import { renderOrderStatusEmail } from '@/utils/order/orderStatusEmail'
import { renderPickupManagerStatusEmail } from '@/utils/order/pickupManagerEmail'
import {
  findPickupId,
  getPickupManagerEmail,
  type PickupManagerEmails,
} from '@/utils/order/pickupManagers'
import { verifyNotionSignature } from '@/utils/order/verifyNotionSignature'

export type StatusOrder = {
  pageId: string
  orderNumber: string
  email: string
  status: string
  notifiedStatus: string
  delivery: string
  handover: string
  token?: string
}

export type StatusEmail = {
  to: string
  subject: string
  html: string
  text: string
  idempotencyKey: string
}

export type StatusWebhookDeps = {
  secret: string | undefined
  siteUrl: string
  managerEmails: PickupManagerEmails
  readOrder: (pageId: string) => Promise<StatusOrder | undefined>
  sendEmail: (email: StatusEmail) => Promise<TransactionalResult>
  markNotified: (pageId: string, status: string) => Promise<void>
  reportFailure: (alert: FailureAlert) => void
}

type WebhookRequest = {
  rawBody: string
  signature: string | null
}

const OK = 200
const UNAUTHORIZED = 401
const UNAVAILABLE = 503

const PERMANENT_EMAIL_FAILURE = /^http 4(?!29)\d\d$/

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const readVerificationToken = (payload: unknown) =>
  typeof payload === 'object' &&
  payload !== null &&
  'verification_token' in payload &&
  typeof payload.verification_token === 'string'
    ? payload.verification_token
    : undefined

const readPageId = (payload: unknown) =>
  typeof payload === 'object' &&
  payload !== null &&
  'entity' in payload &&
  typeof payload.entity === 'object' &&
  payload.entity !== null &&
  'id' in payload.entity &&
  typeof payload.entity.id === 'string'
    ? payload.entity.id
    : undefined

const safely = async <T>(task: () => Promise<T>): Promise<T | Error> => {
  try {
    return await task()
  } catch (error) {
    return error instanceof Error ? error : new Error('unknown error')
  }
}

const notifyManager = async (
  deps: StatusWebhookDeps,
  order: StatusOrder,
  status: NotifiableStatus,
) => {
  const pickupId = findPickupId(order.handover)
  const to =
    order.delivery === DELIVERY_LABELS['osobni-prevzeti'] && pickupId !== undefined
      ? getPickupManagerEmail(deps.managerEmails, pickupId)
      : undefined
  if (pickupId === undefined || to === undefined) {
    return
  }
  const sent = await safely(() =>
    deps.sendEmail({
      to,
      idempotencyKey: `order-${order.orderNumber}-manager-status-${STATUS_KEYS[status]}`,
      ...renderPickupManagerStatusEmail({
        orderNumber: order.orderNumber,
        status,
        pickupId,
        siteUrl: deps.siteUrl,
      }),
    }),
  )
  if (sent instanceof Error || !sent.ok) {
    deps.reportFailure({
      area: 'order-email-manager',
      code: sent instanceof Error ? sent.name : sent.code,
      orderNumber: order.orderNumber,
    })
  }
}

const notifyCustomer = async (
  deps: StatusWebhookDeps,
  order: StatusOrder,
  status: NotifiableStatus,
) => {
  const parsedEmail = emailSchema.safeParse(order.email)
  if (!parsedEmail.success) {
    console.warn(`Order ${order.orderNumber} status email skipped: no valid email`)
    return OK
  }
  const sent = await safely(() =>
    deps.sendEmail({
      to: parsedEmail.data,
      idempotencyKey: `order-${order.orderNumber}-status-${STATUS_KEYS[status]}`,
      ...renderOrderStatusEmail({
        orderNumber: order.orderNumber,
        status,
        siteUrl: deps.siteUrl,
        token: order.token,
      }),
    }),
  )
  if (sent instanceof Error || !sent.ok) {
    const code = sent instanceof Error ? sent.name : sent.code
    deps.reportFailure({
      area: 'order-status-email',
      code,
      orderNumber: order.orderNumber,
    })
    return !(sent instanceof Error) && PERMANENT_EMAIL_FAILURE.test(sent.code)
      ? OK
      : UNAVAILABLE
  }
  const marked = await safely(() => deps.markNotified(order.pageId, status))
  if (marked instanceof Error) {
    deps.reportFailure({
      area: 'order-status-mark',
      code: marked.name,
      orderNumber: order.orderNumber,
    })
    return UNAVAILABLE
  }
  return OK
}

const notify = async (deps: StatusWebhookDeps, order: StatusOrder) => {
  const { status } = order
  if (!isOneOf(status, NOTIFIABLE_STATUSES) || status === order.notifiedStatus) {
    return OK
  }
  const [, customerStatus] = await Promise.all([
    notifyManager(deps, order, status),
    notifyCustomer(deps, order, status),
  ])
  return customerStatus
}

export const processStatusWebhook = async (
  deps: StatusWebhookDeps,
  { rawBody, signature }: WebhookRequest,
): Promise<number> => {
  const payload = parseJson(rawBody)
  const verificationToken = readVerificationToken(payload)
  if (verificationToken !== undefined) {
    console.info(`Notion webhook verification token: ${verificationToken}`)
    return OK
  }
  if (deps.secret === undefined || deps.secret === '') {
    return UNAVAILABLE
  }
  if (!verifyNotionSignature(rawBody, signature, deps.secret)) {
    return UNAUTHORIZED
  }
  const pageId = readPageId(payload)
  if (pageId === undefined) {
    return OK
  }
  const order = await safely(() => deps.readOrder(pageId))
  if (order instanceof Error) {
    deps.reportFailure({ area: 'order-status-read', code: order.name })
    return UNAVAILABLE
  }
  return order === undefined ? OK : notify(deps, order)
}

import { CONTACT_EMAIL } from '@/consts'
import type { FailureAlert } from '@/utils/alert/failureEmail'
import type { TransactionalResult } from '@/utils/email/resendTransactional'
import { emailSchema } from '@/utils/newsletter/emailSchema'
import { renderOrderEmail, renderOrderNotice } from '@/utils/order/orderEmail'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import { renderPickupManagerNewOrderEmail } from '@/utils/order/pickupManagerEmail'
import {
  getPickupManagerEmail,
  type PickupManagerEmails,
} from '@/utils/order/pickupManagers'

export type OutgoingEmail = {
  to: string
  subject: string
  html: string
  text: string
  idempotencyKey: string
  replyTo?: string
}

export type OrderEmailDeps = {
  siteUrl: string
  managerEmails: PickupManagerEmails
  sendEmail: (email: OutgoingEmail) => Promise<TransactionalResult>
  reportFailure: (alert: FailureAlert) => void
}

const INVALID_EMAIL: TransactionalResult = { ok: false, code: 'invalid customer email' }

type EmailKind = 'customer' | 'notice' | 'manager'

const FAILURE_AREA_BY_KIND = {
  customer: 'order-email-customer',
  notice: 'order-email-notice',
  manager: 'order-email-manager',
} as const satisfies Record<EmailKind, FailureAlert['area']>

const sendCustomerEmail = async (
  deps: OrderEmailDeps,
  placed: PlacedOrder,
  customerEmail: string | undefined,
): Promise<TransactionalResult> => {
  if (customerEmail === undefined) {
    return INVALID_EMAIL
  }
  const { subject, html, text } = renderOrderEmail(placed, deps.siteUrl)
  return deps.sendEmail({
    to: customerEmail,
    idempotencyKey: `order-${placed.orderNumber}-customer`,
    subject,
    html,
    text,
  })
}

const sendNoticeEmail = async (
  deps: OrderEmailDeps,
  placed: PlacedOrder,
  customerEmail: string | undefined,
  notionUrl: string | undefined,
): Promise<TransactionalResult> => {
  const { subject, html, text } = renderOrderNotice(placed, deps.siteUrl, notionUrl)
  return deps.sendEmail({
    to: CONTACT_EMAIL,
    idempotencyKey: `order-${placed.orderNumber}-notice`,
    subject,
    html,
    text,
    replyTo: customerEmail,
  })
}

const sendManagerEmail = async (
  deps: OrderEmailDeps,
  placed: PlacedOrder,
): Promise<TransactionalResult | undefined> => {
  const { delivery, pickupLocation } = placed.request
  const to = getPickupManagerEmail(deps.managerEmails, pickupLocation)
  if (delivery !== 'osobni-prevzeti' || pickupLocation === null || to === undefined) {
    return undefined
  }
  return deps.sendEmail({
    to,
    idempotencyKey: `order-${placed.orderNumber}-manager-new`,
    ...renderPickupManagerNewOrderEmail({
      placed,
      pickupId: pickupLocation,
      siteUrl: deps.siteUrl,
    }),
  })
}

const settle = async (
  deps: OrderEmailDeps,
  orderNumber: string,
  kind: EmailKind,
  task: () => Promise<TransactionalResult | undefined>,
) => {
  const report = (code: string) => {
    deps.reportFailure({ area: FAILURE_AREA_BY_KIND[kind], code, orderNumber })
  }
  try {
    const result = await task()
    if (result !== undefined && !result.ok) {
      report(result.code)
    }
  } catch (error) {
    report(error instanceof Error ? error.name : 'unknown error')
  }
}

export const dispatchOrderEmails = async (
  deps: OrderEmailDeps,
  placed: PlacedOrder,
  notionUrl?: string,
) => {
  const parsedEmail = emailSchema.safeParse(placed.request.customer.email)
  const customerEmail = parsedEmail.success ? parsedEmail.data : undefined
  const { orderNumber } = placed
  await Promise.all([
    settle(deps, orderNumber, 'customer', () =>
      sendCustomerEmail(deps, placed, customerEmail),
    ),
    settle(deps, orderNumber, 'notice', () =>
      sendNoticeEmail(deps, placed, customerEmail, notionUrl),
    ),
    settle(deps, orderNumber, 'manager', () => sendManagerEmail(deps, placed)),
  ])
}

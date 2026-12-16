import { SITE_URL } from 'astro:env/server'

import { CONTACT_EMAIL } from '@/consts'
import { reportFailure } from '@/utils/alert/reportFailure'
import {
  sendTransactionalEmail,
  type TransactionalResult,
} from '@/utils/email/resendTransactional'
import { emailSchema } from '@/utils/newsletter/emailSchema'
import { renderOrderEmail, renderOrderNotice } from '@/utils/order/orderEmail'
import type { PlacedOrder } from '@/utils/order/orderSchema'

const INVALID_EMAIL: TransactionalResult = { ok: false, code: 'invalid customer email' }

type EmailKind = 'customer' | 'notice'

const reportEmailFailure = (orderNumber: string, kind: EmailKind, code: string) => {
  reportFailure({
    area: kind === 'customer' ? 'order-email-customer' : 'order-email-notice',
    code,
    orderNumber,
  })
}

const sendCustomerEmail = async (
  placed: PlacedOrder,
  customerEmail: string | undefined,
): Promise<TransactionalResult> => {
  if (customerEmail === undefined) {
    return INVALID_EMAIL
  }
  const { subject, html, text } = renderOrderEmail(placed, SITE_URL)
  return sendTransactionalEmail({
    to: customerEmail,
    idempotencyKey: `order-${placed.orderNumber}-customer`,
    subject,
    html,
    text,
  })
}

const sendNoticeEmail = async (
  placed: PlacedOrder,
  customerEmail: string | undefined,
  notionUrl: string | undefined,
): Promise<TransactionalResult> => {
  const { subject, html, text } = renderOrderNotice(placed, SITE_URL, notionUrl)
  return sendTransactionalEmail({
    to: CONTACT_EMAIL,
    idempotencyKey: `order-${placed.orderNumber}-notice`,
    subject,
    html,
    text,
    replyTo: customerEmail,
  })
}

const settle = async (
  orderNumber: string,
  kind: EmailKind,
  task: () => Promise<TransactionalResult>,
) => {
  try {
    const result = await task()
    if (!result.ok) {
      reportEmailFailure(orderNumber, kind, result.code)
    }
  } catch (error) {
    reportEmailFailure(
      orderNumber,
      kind,
      error instanceof Error ? error.name : 'unknown error',
    )
  }
}

export const sendOrderEmails = async (placed: PlacedOrder, notionUrl?: string) => {
  const parsedEmail = emailSchema.safeParse(placed.request.customer.email)
  const customerEmail = parsedEmail.success ? parsedEmail.data : undefined
  await Promise.all([
    settle(placed.orderNumber, 'customer', () =>
      sendCustomerEmail(placed, customerEmail),
    ),
    settle(placed.orderNumber, 'notice', () =>
      sendNoticeEmail(placed, customerEmail, notionUrl),
    ),
  ])
}

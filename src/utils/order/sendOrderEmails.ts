import { SITE_URL } from 'astro:env/server'

import { CONTACT_EMAIL } from '@/consts'
import {
  sendTransactionalEmail,
  type TransactionalResult,
} from '@/utils/email/resendTransactional'
import { emailSchema } from '@/utils/newsletter/emailSchema'
import { renderOrderEmail, renderOrderNotice } from '@/utils/order/orderEmail'
import type { PlacedOrder } from '@/utils/order/orderSchema'

const INVALID_EMAIL: TransactionalResult = { ok: false, code: 'invalid customer email' }

const logFailure = (orderNumber: string, kind: string, result: TransactionalResult) => {
  if (!result.ok) {
    console.error(`Order ${orderNumber} ${kind} email failed: ${result.code}`)
  }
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
  kind: string,
  task: () => Promise<TransactionalResult>,
) => {
  try {
    logFailure(orderNumber, kind, await task())
  } catch (error) {
    console.error(
      `Order ${orderNumber} ${kind} email failed: ${error instanceof Error ? error.name : 'unknown error'}`,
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

import type { APIRoute } from 'astro'
import {
  NOTION_WEBHOOK_VERIFICATION_TOKEN,
  PICKUP_MANAGER_EMAILS,
  SITE_URL,
} from 'astro:env/server'

import { reportFailure } from '@/utils/alert/reportFailure'
import { sendTransactionalEmail } from '@/utils/email/resendTransactional'
import { notionConfig } from '@/utils/notion/config'
import {
  readOrderStatus,
  writeNotifiedStatus,
} from '@/utils/order/notion/readOrderStatus'
import { parsePickupManagerEmails } from '@/utils/order/pickupManagers'
import { processStatusWebhook } from '@/utils/order/processStatusWebhook'

export const prerender = false

const NOT_CONFIGURED = new Error('Notion is not configured')

export const POST: APIRoute = async ({ request }) => {
  const status = await processStatusWebhook(
    {
      secret: NOTION_WEBHOOK_VERIFICATION_TOKEN,
      siteUrl: SITE_URL,
      managerEmails: parsePickupManagerEmails(PICKUP_MANAGER_EMAILS),
      readOrder: (pageId) =>
        notionConfig === undefined
          ? Promise.reject(NOT_CONFIGURED)
          : readOrderStatus(notionConfig, pageId),
      sendEmail: sendTransactionalEmail,
      reportFailure,
      markNotified: (pageId, orderStatus) =>
        notionConfig === undefined
          ? Promise.reject(NOT_CONFIGURED)
          : writeNotifiedStatus(notionConfig, pageId, orderStatus),
    },
    {
      rawBody: await request.text(),
      signature: request.headers.get('x-notion-signature'),
    },
  )
  return new Response(null, { status, headers: { 'cache-control': 'no-store' } })
}

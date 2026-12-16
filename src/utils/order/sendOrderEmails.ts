import { PICKUP_MANAGER_EMAILS, SITE_URL } from 'astro:env/server'

import { reportFailure } from '@/utils/alert/reportFailure'
import { sendTransactionalEmail } from '@/utils/email/resendTransactional'
import { dispatchOrderEmails } from '@/utils/order/dispatchOrderEmails'
import type { PlacedOrder } from '@/utils/order/orderSchema'
import { parsePickupManagerEmails } from '@/utils/order/pickupManagers'

export const sendOrderEmails = (placed: PlacedOrder, notionUrl?: string) =>
  dispatchOrderEmails(
    {
      siteUrl: SITE_URL,
      managerEmails: parsePickupManagerEmails(PICKUP_MANAGER_EMAILS),
      sendEmail: sendTransactionalEmail,
      reportFailure,
    },
    placed,
    notionUrl,
  )

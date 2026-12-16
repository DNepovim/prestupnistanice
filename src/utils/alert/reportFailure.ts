import { ENV_NAME, SITE_URL } from 'astro:env/server'
import { waitUntil } from '@vercel/functions'

import { createFailureReporter } from '@/utils/alert/createFailureReporter'
import { sendTransactionalEmail } from '@/utils/email/resendTransactional'

export const reportFailure = createFailureReporter({
  isEnabled: ENV_NAME === 'production',
  siteUrl: SITE_URL,
  now: () => new Date(),
  sendEmail: sendTransactionalEmail,
  schedule: waitUntil,
})

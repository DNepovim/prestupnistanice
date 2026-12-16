import { ENV_NAME, SENTRY_DSN } from 'astro:env/server'
import * as Sentry from '@sentry/astro'

import { createSentryOptions } from '@/utils/sentry/createSentryOptions'

Sentry.init(createSentryOptions({ dsn: SENTRY_DSN, envName: ENV_NAME }))

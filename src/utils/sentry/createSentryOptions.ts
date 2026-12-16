import type { init } from '@sentry/astro'

import { scrubBreadcrumb, scrubSentryEvent } from '@/utils/sentry/scrubEvent'

type SentryOptions = NonNullable<Parameters<typeof init>[0]>

type SentryEnvironment = {
  dsn: string | undefined
  envName: string
}

export const createSentryOptions = ({
  dsn,
  envName,
}: SentryEnvironment): SentryOptions => ({
  dsn: envName === 'production' ? dsn : undefined,
  environment: envName,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    queues: false,
    stackFrameVariables: false,
  },
  beforeSend: scrubSentryEvent,
  beforeBreadcrumb: scrubBreadcrumb,
})

import {
  buildAlertKey,
  renderFailureEmail,
  type FailureAlert,
} from '@/utils/alert/failureEmail'
import type { TransactionalResult } from '@/utils/email/resendTransactional'

type AlertEmail = ReturnType<typeof renderFailureEmail>

type FailureReporterDeps = {
  isEnabled: boolean
  siteUrl: string
  now: () => Date
  sendEmail: (email: AlertEmail) => Promise<TransactionalResult>
  schedule: (task: Promise<void>) => void
}

type ReportedFailure = FailureAlert & { detail?: string }

const logAlertFailure = (reason: string) => {
  console.error(`Failure alert not sent: ${reason}`)
}

export const createFailureReporter = ({
  isEnabled,
  siteUrl,
  now,
  sendEmail,
  schedule,
}: FailureReporterDeps) => {
  const sentKeys = new Set<string>()

  const deliver = async (alert: FailureAlert, at: Date) => {
    try {
      const result = await sendEmail(renderFailureEmail({ alert, at, siteUrl }))
      if (!result.ok) {
        logAlertFailure(result.code)
      }
    } catch (error) {
      logAlertFailure(error instanceof Error ? error.name : 'unknown error')
    }
  }

  return ({ detail, ...alert }: ReportedFailure) => {
    const orderPart = alert.orderNumber === undefined ? '' : ` order ${alert.orderNumber}`
    const detailPart = detail === undefined ? '' : `: ${detail}`
    console.error(`Failure [${alert.area}] ${alert.code}${orderPart}${detailPart}`)
    if (!isEnabled) {
      return
    }
    const at = now()
    const key = buildAlertKey(alert, at)
    if (sentKeys.has(key)) {
      return
    }
    sentKeys.add(key)
    schedule(deliver(alert, at))
  }
}

import { OWNER_ALERT_EMAIL } from '@/consts'
import { FAILURE_AREAS, type FailureArea } from '@/utils/alert/failureAreas'
import {
  boxRow,
  eyebrowRow,
  headingRow,
  paragraphRow,
  renderArchEmail,
} from '@/utils/email/archRows'
import { escapeHtml } from '@/utils/email/escapeHtml'
import { tp } from '@/utils/tp'

export type FailureAlert = {
  area: FailureArea
  code: string
  orderNumber?: string
}

type AlertEmailInput = {
  alert: FailureAlert
  at: Date
  siteUrl: string
}

const HOUR_MS = 3_600_000
const MAX_CODE_LENGTH = 60

const toSafeCode = (code: string) =>
  code.replaceAll(/[^\w .:-]/g, '').slice(0, MAX_CODE_LENGTH)

const toKeyPart = (value: string) =>
  value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '')

const formatTime = (at: Date) =>
  new Intl.DateTimeFormat('cs-CZ', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'Europe/Prague',
  }).format(at)

export const buildAlertKey = ({ area, code }: FailureAlert, at: Date) =>
  `alert-${area}-${toKeyPart(code)}-${String(Math.floor(at.getTime() / HOUR_MS))}`

export const renderFailureEmail = ({ alert, at, siteUrl }: AlertEmailInput) => {
  const areaLabel = FAILURE_AREAS[alert.area]
  const code = toSafeCode(alert.code)
  const time = formatTime(at)
  const subject = `Chyba na webu: ${areaLabel}`
  const advice =
    'Zkontrolujte prosím logy ve Vercelu a stav objednávek v Notionu. Upozornění o stejné chybě chodí nejvýše jednou za hodinu.'
  const details = [
    `<span style="font-size: 12px; line-height: 16px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: bold">Kód chyby</span><br />${escapeHtml(code)}`,
    ...(alert.orderNumber === undefined
      ? []
      : [
          `<span style="font-size: 12px; line-height: 16px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: bold">Číslo objednávky</span><br />${escapeHtml(alert.orderNumber)}`,
        ]),
    `<span style="font-size: 12px; line-height: 16px; letter-spacing: 1.5px; text-transform: uppercase; font-weight: bold">Čas</span><br />${escapeHtml(time)}`,
  ].join('<br /><br />')
  const content = [
    eyebrowRow('Upozornění'),
    headingRow(tp(subject)),
    paragraphRow(escapeHtml(tp(advice)), 22),
    boxRow(details),
    '<tr><td style="padding: 0 0 28px 0; font-size: 0; line-height: 0">&nbsp;</td></tr>',
  ].join('\n')
  return {
    to: OWNER_ALERT_EMAIL,
    subject,
    html: renderArchEmail({
      title: subject,
      preheader: `${areaLabel}: ${code}`,
      content,
      siteUrl: siteUrl.replace(/\/$/, ''),
    }),
    text: [
      tp(subject),
      tp(advice),
      `Kód chyby: ${code}`,
      ...(alert.orderNumber === undefined
        ? []
        : [`Číslo objednávky: ${alert.orderNumber}`]),
      `Čas: ${time}`,
    ].join('\n\n'),
    idempotencyKey: buildAlertKey(alert, at),
  }
}

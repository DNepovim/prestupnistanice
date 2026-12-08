import { ARCH_HEAD, ARCH_TAIL } from '@/utils/email/archFrame.generated'
import { escapeHtml } from '@/utils/email/escapeHtml'

type ArchEmail = {
  title: string
  preheader: string
  content: string
  siteUrl: string
}

type SummaryRow = {
  label: string
  value: string
  isStrong?: boolean
}

const BODY_FONT = 'Arial, Helvetica, sans-serif'
const HEAD_FONT = "Georgia, 'Times New Roman', serif"
const DASHED_RULE = '1px dashed #b9b4a6'

const bodyStyle = (size: number, lineHeight: number) =>
  `font-family: ${BODY_FONT}; font-size: ${String(size)}px; line-height: ${String(lineHeight)}px; color: #000000`

export const renderArchEmail = ({ title, preheader, content, siteUrl }: ArchEmail) =>
  [
    ARCH_HEAD.replaceAll('[[title]]', () => escapeHtml(title)).replaceAll(
      '[[preheader]]',
      () => escapeHtml(preheader),
    ),
    content,
    ARCH_TAIL,
  ]
    .join('\n')
    .replaceAll('[[siteUrl]]', () => siteUrl)

export const eyebrowRow = (text: string) =>
  `<tr>
  <td class="pad" style="padding: 20px 40px 0 40px; font-family: ${BODY_FONT}; font-size: 12px; line-height: 16px; letter-spacing: 1.5px; text-transform: uppercase; color: #000000; font-weight: bold">
    ${escapeHtml(text)} &nbsp;<span aria-hidden="true" class="mark" style="color: #6b675c">¶</span>
  </td>
</tr>`

export const headingRow = (text: string) =>
  `<tr>
  <td class="pad" style="padding: 10px 40px 0 40px">
    <h1 class="h1" style="margin: 0; font-family: ${HEAD_FONT}; font-weight: bold; color: #000000; font-size: 34px; line-height: 38px">${escapeHtml(text)}</h1>
  </td>
</tr>`

export const subheadingRow = (text: string) =>
  `<tr>
  <td class="pad" style="padding: 30px 40px 0 40px">
    <h2 style="margin: 0; font-family: ${HEAD_FONT}; font-weight: bold; color: #000000; font-size: 22px; line-height: 28px">${escapeHtml(text)}</h2>
  </td>
</tr>`

export const paragraphRow = (innerHtml: string, topPadding = 14) =>
  `<tr>
  <td class="pad" style="padding: ${String(topPadding)}px 40px 0 40px; ${bodyStyle(16, 26)}">
    ${innerHtml}
  </td>
</tr>`

export const boxRow = (innerHtml: string) =>
  `<tr>
  <td class="pad" style="padding: 24px 40px 0 40px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td class="box rule" bgcolor="#f6f3ea" style="background-color: #f6f3ea; border: ${DASHED_RULE}; padding: 18px 20px; ${bodyStyle(16, 26)}">
          ${innerHtml}
        </td>
      </tr>
    </table>
  </td>
</tr>`

export const tableRow = (innerHtml: string, topPadding = 14) =>
  `<tr>
  <td class="pad" style="padding: ${String(topPadding)}px 40px 0 40px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${innerHtml}
    </table>
  </td>
</tr>`

export const itemTableRow = (
  coverUrl: string | undefined,
  coverAlt: string,
  detailHtml: string,
  totalHtml: string,
) => `      <tr>
        ${
          coverUrl === undefined
            ? ''
            : `<td class="rule" width="64" valign="top" style="width: 64px; padding: 14px 14px 14px 0; border-top: ${DASHED_RULE}">
          <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(coverAlt)}" width="64" style="display: block; border: 0; width: 64px; height: auto" />
        </td>`
        }
        <td class="rule" valign="top"${coverUrl === undefined ? ' colspan="2"' : ''} style="padding: 14px 12px 14px 0; border-top: ${DASHED_RULE}; ${bodyStyle(16, 24)}">${detailHtml}</td>
        <td class="rule" valign="top" align="right" style="padding: 14px 0; border-top: ${DASHED_RULE}; white-space: nowrap; ${bodyStyle(16, 24)}">${totalHtml}</td>
      </tr>`

export const summaryTableRow = ({ label, value, isStrong = false }: SummaryRow) => {
  const weight = isStrong ? 'font-weight: bold; ' : ''
  const border = isStrong ? '1px solid #000000' : DASHED_RULE
  return `      <tr>
        <td class="rule" valign="top" style="padding: 10px 12px 10px 0; border-top: ${border}; ${weight}${bodyStyle(16, 24)}">${label}</td>
        <td class="rule" valign="top" align="right" style="padding: 10px 0; border-top: ${border}; white-space: nowrap; ${weight}${bodyStyle(16, 24)}">${escapeHtml(value)}</td>
      </tr>`
}

export const linkHtml = (href: string, text: string) =>
  `<a class="lnk" href="${escapeHtml(href)}" style="color: #2f6360; text-decoration: underline">${escapeHtml(text)}</a>`

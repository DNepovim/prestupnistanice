import { BANK_ACCOUNT } from '@/consts'
import { getIbanFromAccount } from '@/utils/payment/iban'

const MESSAGE_MAX_LENGTH = 60
const DIACRITICS = /\p{M}/gu
const UNSAFE_CHARACTERS = /[^A-Z0-9 .,:/_-]+/g
const REPEATED_SPACES = / {2,}/g

export const toSpaydMessage = (message: string) =>
  message
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .toUpperCase()
    .replace(UNSAFE_CHARACTERS, ' ')
    .replace(REPEATED_SPACES, ' ')
    .trim()
    .slice(0, MESSAGE_MAX_LENGTH)
    .trim()

type SpaydFields = {
  amount?: number
  variableSymbol?: string
  message: string
}

export const createSpayd = ({ amount, variableSymbol, message }: SpaydFields) => {
  const iban = getIbanFromAccount(BANK_ACCOUNT)
  return [
    'SPD',
    '1.0',
    ...(iban === undefined ? [] : [`ACC:${iban}`]),
    ...(amount === undefined ? [] : [`AM:${amount.toFixed(2)}`]),
    'CC:CZK',
    ...(variableSymbol === undefined ? [] : [`X-VS:${variableSymbol}`]),
    `MSG:${toSpaydMessage(message)}`,
  ].join('*')
}

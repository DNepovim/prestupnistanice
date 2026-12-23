const COUNTRY_CODE = 'CZ'
const COUNTRY_DIGITS = '1235'
const CHECK_PLACEHOLDER = '00'
const MODULUS = 97n
const CHECK_BASE = 98n
const BANK_LENGTH = 4
const PREFIX_LENGTH = 6
const NUMBER_LENGTH = 10
const ACCOUNT_PATTERN = /^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/

export const getIbanFromAccount = (account: string) => {
  const match = ACCOUNT_PATTERN.exec(account)
  if (match === null) {
    return undefined
  }
  const [, prefix = '', number = '', bank = ''] = match
  const bban = `${bank.padStart(BANK_LENGTH, '0')}${prefix.padStart(PREFIX_LENGTH, '0')}${number.padStart(NUMBER_LENGTH, '0')}`
  const remainder = BigInt(`${bban}${COUNTRY_DIGITS}${CHECK_PLACEHOLDER}`) % MODULUS
  const check = String(CHECK_BASE - remainder).padStart(2, '0')
  return `${COUNTRY_CODE}${check}${bban}`
}

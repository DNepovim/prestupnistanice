const TOKEN_BYTES = 18

const ORDER_TOKEN_PATTERN = /^[\w-]{24,64}$/

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCodePoint(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')

export const createOrderToken = () =>
  toBase64Url(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)))

export const isOrderToken = (value: string | undefined): value is string =>
  value !== undefined && ORDER_TOKEN_PATTERN.test(value)

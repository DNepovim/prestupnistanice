const NUMBER_LENGTH = 8
const NUMBER_RADIX = 10
const NUMBER_PATTERN = /^PS-(\d{1,10})$/

export const createOrderNumber = () =>
  `PS-${Array.from(crypto.getRandomValues(new Uint32Array(NUMBER_LENGTH)), (value) =>
    String(value % NUMBER_RADIX),
  ).join('')}`

export const getVariableSymbol = (orderNumber: string) =>
  NUMBER_PATTERN.exec(orderNumber)?.[1]

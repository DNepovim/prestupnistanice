import { createHmac, timingSafeEqual } from 'node:crypto'

const SIGNATURE_PREFIX = 'sha256='

export const verifyNotionSignature = (
  rawBody: string,
  signature: string | null,
  secret: string,
) => {
  if (signature?.startsWith(SIGNATURE_PREFIX) !== true) {
    return false
  }
  const received = Buffer.from(signature.slice(SIGNATURE_PREFIX.length), 'utf8')
  const expected = Buffer.from(
    createHmac('sha256', secret).update(rawBody).digest('hex'),
    'utf8',
  )
  return received.length === expected.length && timingSafeEqual(received, expected)
}

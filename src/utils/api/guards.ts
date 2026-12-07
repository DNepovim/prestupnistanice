const MAX_BODY_LENGTH = 20_000

export const hasJsonContentType = (request: Request) =>
  (request.headers.get('content-type') ?? '').startsWith('application/json')

export const isTooLarge = (request: Request) =>
  Number(request.headers.get('content-length') ?? 0) > MAX_BODY_LENGTH

export const readJsonBody = async (request: Request): Promise<unknown> => {
  const text = await request.text().catch(() => '')
  if (text.length > MAX_BODY_LENGTH) {
    return undefined
  }
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

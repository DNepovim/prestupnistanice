import type { APIRoute } from 'astro'

import { reportFailure } from '@/utils/alert/reportFailure'
import { hasJsonContentType, isTooLarge, readJsonBody } from '@/utils/api/guards'
import { json } from '@/utils/api/json'
import { emailSchema, newsletterRequestSchema } from '@/utils/newsletter/emailSchema'
import { subscribeFromForm } from '@/utils/newsletter/subscribe'
import { isBotRequest } from '@/utils/security/isBotRequest'
import { createRateLimiter } from '@/utils/security/rateLimit'

export const prerender = false

const rateLimit = createRateLimiter(5, 10 * 60 * 1000)

const SUBSCRIBED = {
  ok: true,
  message: 'Zkontrolujte schránku a potvrďte odběr.',
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (!hasJsonContentType(request)) {
    return json(
      { error: 'unsupported-media-type', message: 'Nepodporovaný formát.' },
      415,
    )
  }

  if (!rateLimit(clientAddress)) {
    return json(
      {
        error: 'rate-limited',
        message: 'Příliš mnoho pokusů. Zkuste to prosím později.',
      },
      429,
    )
  }

  if (await isBotRequest()) {
    return json({ error: 'bot', message: 'Požadavek se nepodařilo ověřit.' }, 403)
  }

  if (isTooLarge(request)) {
    return json({ error: 'too-large', message: 'Požadavek je příliš velký.' }, 413)
  }

  const parsed = newsletterRequestSchema.safeParse(await readJsonBody(request))

  if (!parsed.success) {
    return json(
      { error: 'invalid-request', message: 'Požadavek se nepodařilo ověřit.' },
      400,
    )
  }

  const email = emailSchema.safeParse(parsed.data.email)

  if (!email.success) {
    return json({ error: 'invalid-email', message: 'Zadejte prosím platný e-mail.' }, 422)
  }

  const result = await subscribeFromForm(email.data)

  if (result.status === 'unconfigured') {
    return json(
      {
        error: 'unavailable',
        message: 'Přihlášení k odběru je teď nedostupné. Zkuste to prosím později.',
      },
      503,
    )
  }

  if (result.status === 'unavailable') {
    reportFailure({ area: 'newsletter', code: result.reason })
    return json(
      {
        error: 'upstream-error',
        message: 'Přihlášení se nepodařilo. Zkuste to prosím za chvíli.',
      },
      502,
    )
  }

  return json(SUBSCRIBED, 200)
}

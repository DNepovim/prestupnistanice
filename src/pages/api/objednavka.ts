import type { APIRoute } from 'astro'
import { waitUntil } from '@vercel/functions'

import { hasJsonContentType, isTooLarge, readJsonBody } from '@/utils/api/guards'
import { json } from '@/utils/api/json'
import { createOrderNumber } from '@/utils/order/orderNumber'
import { orderRequestSchema } from '@/utils/order/orderSchema'
import { priceOrder } from '@/utils/order/priceOrder'
import { sendOrderEmails } from '@/utils/order/sendOrderEmails'
import { submitOrder } from '@/utils/order/submitOrder'
import { isBotRequest } from '@/utils/security/isBotRequest'
import { createRateLimiter } from '@/utils/security/rateLimit'
import { findShortage } from '@/utils/stock/findShortage'
import { getStock } from '@/utils/stock/getStock'

export const prerender = false

const rateLimit = createRateLimiter(10, 10 * 60 * 1000)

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
    return json({ error: 'too-large', message: 'Objednávka je příliš velká.' }, 413)
  }

  const parsed = orderRequestSchema.safeParse(await readJsonBody(request))

  if (!parsed.success) {
    return json(
      { error: 'invalid-order', message: 'Objednávku se nepodařilo ověřit.' },
      400,
    )
  }

  try {
    const priced = await priceOrder(parsed.data)

    if (!priced.ok) {
      return json({ error: 'invalid-order', message: priced.message }, 422)
    }

    const shortage = findShortage(priced.summary.items, await getStock({ fresh: true }))

    if (shortage !== undefined) {
      return json({ error: 'out-of-stock', message: shortage }, 409)
    }

    const { placed, isDuplicate, notionUrl } = await submitOrder({
      orderNumber: createOrderNumber(),
      summary: priced.summary,
      request: parsed.data,
    })

    if (!isDuplicate) {
      waitUntil(sendOrderEmails(placed, notionUrl))
    }

    return json({ orderNumber: placed.orderNumber, summary: placed.summary }, 200)
  } catch {
    return json(
      {
        error: 'server-error',
        message: 'Objednávku se nepodařilo odeslat. Zkuste to prosím za chvíli.',
      },
      500,
    )
  }
}

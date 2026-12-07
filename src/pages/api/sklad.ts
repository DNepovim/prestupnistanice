import type { APIRoute } from 'astro'

import { getStock } from '@/utils/stock/getStock'

export const prerender = false

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await getStock()), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=30',
      'vercel-cdn-cache-control': 'max-age=60, stale-while-revalidate=300',
    },
  })

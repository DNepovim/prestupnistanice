import type { APIRoute } from 'astro'

import { getLlmsTxt } from '@/utils/ai/getLlmsTxt'
import { requireSite } from '@/utils/schema/url'

export const GET: APIRoute = async ({ site }) =>
  new Response(await getLlmsTxt(requireSite(site)), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })

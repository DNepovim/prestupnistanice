import type { APIRoute, GetStaticPaths } from 'astro'

import { getOgCards } from '@/utils/og/getOgCards'
import { renderOgCard } from '@/utils/og/renderCard'

export const getStaticPaths = (async () => {
  const cards = await getOgCards()
  return cards.map((card) => ({ params: { slug: card.key }, props: { card } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{
  card: Awaited<ReturnType<typeof getOgCards>>[number]
}> = async ({ props }) =>
  new Response(new Uint8Array(await renderOgCard(props.card)), {
    headers: { 'Content-Type': 'image/jpeg' },
  })

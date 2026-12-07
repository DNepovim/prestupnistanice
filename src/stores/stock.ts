import { atom } from 'nanostores'

import { MAX_ITEM_COUNT } from '@/configs/order'
import { routes } from '@/routes'
import { updateQuantity } from '@/stores/cart'
import { stockMapSchema, type StockMap } from '@/utils/stock/types'

type CartItem = {
  slug: string
  count: number
}

export const stock = atom<StockMap>({})

const isLoaded = atom(false)

const pending = atom<Promise<void> | undefined>(undefined)

const fetchStock = async () => {
  const response = await fetch(routes.api.stock()).catch(() => undefined)
  const body: unknown = response?.ok
    ? await response.json().catch(() => undefined)
    : undefined
  const parsed = stockMapSchema.safeParse(body)
  if (parsed.success) {
    stock.set(parsed.data)
  }
}

export const refreshStock = (): Promise<void> => {
  const running = pending.get()
  if (running !== undefined) {
    return running
  }
  const started = fetchStock().finally(() => {
    isLoaded.set(true)
    pending.set(undefined)
  })
  pending.set(started)
  return started
}

export const loadStock = async () => {
  if (!isLoaded.get()) {
    await refreshStock()
  }
}

export const isSoldOut = (map: StockMap, slug: string) => {
  const level = map[slug]
  return level !== undefined && (level.dostupnost === 'soldOut' || level.skladem <= 0)
}

export const getMaxCount = (map: StockMap, slug: string) => {
  const level = map[slug]
  if (level === undefined) {
    return MAX_ITEM_COUNT
  }
  return isSoldOut(map, slug) ? 0 : Math.min(MAX_ITEM_COUNT, level.skladem)
}

export const getLowCount = (map: StockMap, slug: string) => {
  const level = map[slug]
  return level?.dostupnost === 'low' && !isSoldOut(map, slug) ? level.skladem : undefined
}

export const clampCartToStock = (items: readonly CartItem[], map: StockMap) => {
  items
    .filter((item) => {
      const max = getMaxCount(map, item.slug)
      return max > 0 && item.count > max
    })
    .forEach((item) => {
      updateQuantity(item.slug, getMaxCount(map, item.slug))
    })
}

import { atom } from 'nanostores'

import type { StockMap } from '@/utils/stock/types'

type CacheEntry = {
  stock: StockMap
  expiresAt: number
}

type StockCacheOptions = {
  load: () => Promise<StockMap>
  onError: (error: unknown) => void
  now?: () => number
  ttlMs?: number
  failureTtlMs?: number
}

const DEFAULT_TTL_MS = 60_000
const DEFAULT_FAILURE_TTL_MS = 10_000

export const createStockCache = ({
  load,
  onError,
  now = Date.now,
  ttlMs = DEFAULT_TTL_MS,
  failureTtlMs = DEFAULT_FAILURE_TTL_MS,
}: StockCacheOptions) => {
  const entry = atom<CacheEntry | undefined>(undefined)
  const pending = atom<Promise<StockMap> | undefined>(undefined)

  const refresh = (): Promise<StockMap> => {
    const running = pending.get()
    if (running !== undefined) {
      return running
    }
    const started = load()
      .then((stock) => {
        entry.set({ stock, expiresAt: now() + ttlMs })
        return stock
      })
      .catch((error: unknown) => {
        onError(error)
        const stale = entry.get()?.stock ?? {}
        entry.set({ stock: stale, expiresAt: now() + failureTtlMs })
        return stale
      })
      .finally(() => {
        pending.set(undefined)
      })
    pending.set(started)
    return started
  }

  const read = (options: { fresh?: boolean } = {}): Promise<StockMap> => {
    const cached = entry.get()
    return cached !== undefined && cached.expiresAt > now() && options.fresh !== true
      ? Promise.resolve(cached.stock)
      : refresh()
  }

  return { read }
}

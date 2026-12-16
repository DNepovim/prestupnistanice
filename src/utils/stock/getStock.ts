import { reportFailure } from '@/utils/alert/reportFailure'
import { notionConfig } from '@/utils/notion/config'
import { describeError } from '@/utils/notion/transport'
import { fetchStockRows, toStockMap } from '@/utils/stock/fetchStock'
import { createStockCache } from '@/utils/stock/stockCache'

const cache = createStockCache({
  load: async () =>
    notionConfig === undefined ? {} : toStockMap(await fetchStockRows(notionConfig)),
  onError: (error) => {
    reportFailure({
      area: 'stock',
      code: error instanceof Error ? error.name : 'unknown error',
      detail: describeError(error),
    })
  },
})

export const getStock = cache.read

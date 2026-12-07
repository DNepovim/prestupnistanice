import { z } from 'astro/zod'

const AVAILABILITIES = ['available', 'low', 'soldOut'] as const

type Availability = (typeof AVAILABILITIES)[number]

const LOW_STOCK_LIMIT = 5

export const stockLevelSchema = z.object({
  skladem: z.number(),
  dostupnost: z.enum(AVAILABILITIES),
})

export const stockMapSchema = z.record(z.string(), stockLevelSchema)

export type StockLevel = z.infer<typeof stockLevelSchema>

export type StockMap = z.infer<typeof stockMapSchema>

export const getAvailability = (inStock: number): Availability => {
  if (inStock <= 0) {
    return 'soldOut'
  }
  return inStock <= LOW_STOCK_LIMIT ? 'low' : 'available'
}

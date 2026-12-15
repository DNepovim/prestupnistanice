import { createRateLimiter } from '@/utils/security/rateLimit'

const LIMIT = 30
const WINDOW_MS = 10 * 60 * 1000

export const allowStatusLookup = createRateLimiter(LIMIT, WINDOW_MS)

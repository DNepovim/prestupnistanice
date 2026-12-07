type Bucket = { count: number; resetAt: number }

type RateLimiter = (key: string) => boolean

export const createRateLimiter = (limit: number, windowMs: number): RateLimiter => {
  const buckets = new Map<string, Bucket>()

  return (key) => {
    const now = Date.now()
    buckets.forEach((bucket, bucketKey) => {
      if (bucket.resetAt <= now) {
        buckets.delete(bucketKey)
      }
    })
    const current = buckets.get(key)
    const bucket = current ?? { count: 0, resetAt: now + windowMs }
    buckets.set(key, { ...bucket, count: bucket.count + 1 })
    return bucket.count < limit
  }
}

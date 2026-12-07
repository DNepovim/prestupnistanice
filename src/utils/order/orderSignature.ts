type CartItem = {
  slug: string
  count: number
}

export const getOrderSignature = (items: readonly CartItem[]) =>
  items
    .map(({ slug, count }) => `${slug}:${String(count)}`)
    .toSorted((a, b) => a.localeCompare(b))
    .join('|')

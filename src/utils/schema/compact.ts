import type { JsonLdNode, JsonLdValue } from '@/utils/schema/types'

const isNode = (value: JsonLdValue): value is JsonLdNode =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isBlank = (value: JsonLdValue | undefined) =>
  value === undefined ||
  value === null ||
  value === '' ||
  (Array.isArray(value) && value.length === 0) ||
  (isNode(value) && Object.keys(value).length === 0)

const compactValue = (value: JsonLdValue): JsonLdValue =>
  Array.isArray(value)
    ? value.map(compactValue).filter((item) => !isBlank(item))
    : isNode(value)
      ? compact(value)
      : value

export const compact = (node: JsonLdNode): JsonLdNode =>
  Object.fromEntries(
    Object.entries(node).flatMap(([key, value]) => {
      if (value === undefined) {
        return []
      }
      const compacted = compactValue(value)
      return isBlank(compacted) ? [] : [[key, compacted]]
    }),
  )

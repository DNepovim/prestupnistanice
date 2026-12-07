import { isNonEmptyString } from 'narrowland'

import { getExcerptText } from '@/utils/getExcerptText'

const EXCERPT_LENGTH = 200

export const getEventExcerpt = (body?: string, description?: string) => {
  const source = [body, description].map((text) => text?.trim()).find(isNonEmptyString)
  return source ? getExcerptText(source, EXCERPT_LENGTH) : undefined
}

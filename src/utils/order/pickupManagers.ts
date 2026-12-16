import { z } from 'astro/zod'

import { PICKUP_IDS, PICKUP_LOCATIONS, type PickupId } from '@/configs/shipping'
import { emailSchema } from '@/utils/newsletter/emailSchema'

export type PickupManagerEmails = Partial<Record<PickupId, string>>

const managersSchema = z.record(z.string(), z.string())

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const EMPTY: PickupManagerEmails = {}

export const parsePickupManagerEmails = (
  raw: string | undefined,
): PickupManagerEmails => {
  if (raw === undefined || raw.trim() === '') {
    return EMPTY
  }
  const parsed = managersSchema.safeParse(parseJson(raw))
  if (!parsed.success) {
    console.warn('PICKUP_MANAGER_EMAILS is not a valid JSON object of strings')
    return EMPTY
  }
  const emails = PICKUP_IDS.flatMap((id) => {
    const value = parsed.data[id]
    return value === undefined ? [] : [{ id, result: emailSchema.safeParse(value) }]
  })
  if (emails.some(({ result }) => !result.success)) {
    console.warn('PICKUP_MANAGER_EMAILS contains an invalid email')
    return EMPTY
  }
  return Object.fromEntries(
    emails.flatMap(({ id, result }) => (result.success ? [[id, result.data]] : [])),
  )
}

export const getPickupManagerEmail = (
  managers: PickupManagerEmails,
  pickupId: PickupId | null,
) => (pickupId === null ? undefined : managers[pickupId])

export const findPickupId = (label: string) =>
  PICKUP_IDS.find((id) => PICKUP_LOCATIONS[id] === label)

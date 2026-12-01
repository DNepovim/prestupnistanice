import { TIME_ZONE } from '@/consts'

const dayFormat = new Intl.DateTimeFormat('cs-CZ', {
  day: 'numeric',
  timeZone: TIME_ZONE,
})
const monthFormat = new Intl.DateTimeFormat('cs-CZ', {
  month: 'long',
  timeZone: TIME_ZONE,
})
const yearFormat = new Intl.DateTimeFormat('cs-CZ', {
  year: 'numeric',
  timeZone: TIME_ZONE,
})

export const getEventDateParts = (date: Date) => ({
  day: dayFormat.format(date),
  month: monthFormat.format(date),
  year: yearFormat.format(date),
})

const isoDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE })

export const isPastEvent = (date: Date, now = new Date()) =>
  isoDayFormat.format(date) < isoDayFormat.format(now)

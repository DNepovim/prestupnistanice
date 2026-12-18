import { TIME_ZONE } from '@/consts'

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE })

const offsetFormat = new Intl.DateTimeFormat('en', {
  timeZone: TIME_ZONE,
  timeZoneName: 'longOffset',
})

const getOffset = (instant: Date) =>
  offsetFormat
    .formatToParts(instant)
    .find((part) => part.type === 'timeZoneName')
    ?.value.replace('GMT', '')

export const getStartDate = (date: Date, time: string | undefined) => {
  const day = dayFormat.format(date)
  const match = time === undefined ? null : TIME_PATTERN.exec(time)
  const [, hours = '', minutes = ''] = match ?? []
  if (match === null) {
    return day
  }
  const clock = `${hours.padStart(2, '0')}:${minutes}`
  const offset = getOffset(new Date(`${day}T${clock}:00Z`))
  return offset === undefined || offset === '' ? day : `${day}T${clock}:00${offset}`
}

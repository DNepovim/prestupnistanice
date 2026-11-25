import type { CollectionEntry } from 'astro:content'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const PERCENT = 100

const deadlineFormat = new Intl.DateTimeFormat('cs-CZ', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export type Funding = {
  goal: number
  raised: number
  percent: number
  fill: number
  remaining: number
  isDone: boolean
  isEnded: boolean
  deadlineLabel?: string
  uses: string[]
}

export const getFunding = (
  data: CollectionEntry<'book'>['data'],
  now: Date = new Date(),
): Funding | undefined => {
  const { fundingGoal: goal, fundingRaised: raised, fundingDeadline: deadline } = data
  if (goal === undefined) {
    return undefined
  }
  const percent = Math.round((raised / goal) * PERCENT)
  const isDone = raised >= goal
  return {
    goal,
    raised,
    percent,
    fill: Math.min(PERCENT, Math.max(0, (raised / goal) * PERCENT)),
    remaining: Math.max(0, goal - raised),
    isDone,
    isEnded: deadline !== undefined && deadline.getTime() + MS_PER_DAY <= now.getTime(),
    deadlineLabel: deadline === undefined ? undefined : deadlineFormat.format(deadline),
    uses: data.fundingUse ?? [],
  }
}

import {
  SENDER_API_TOKEN,
  SENDER_CONFIRMED_GROUP_ID,
  SENDER_PENDING_GROUP_ID,
} from 'astro:env/server'

type SenderConfig = {
  token: string
  pendingGroupId: string
  confirmedGroupId: string
}

const createConfig = (): SenderConfig | undefined =>
  SENDER_API_TOKEN && SENDER_PENDING_GROUP_ID && SENDER_CONFIRMED_GROUP_ID
    ? {
        token: SENDER_API_TOKEN,
        pendingGroupId: SENDER_PENDING_GROUP_ID,
        confirmedGroupId: SENDER_CONFIRMED_GROUP_ID,
      }
    : undefined

export const senderConfig = createConfig()

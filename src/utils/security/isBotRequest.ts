import { checkBotId } from 'botid/server'

import { describeError } from '@/utils/notion/transport'

export const isBotRequest = async (): Promise<boolean> => {
  try {
    const verification = await checkBotId()
    return verification.isBot
  } catch (error) {
    console.error(`BotID check skipped: ${describeError(error)}`)
    return false
  }
}

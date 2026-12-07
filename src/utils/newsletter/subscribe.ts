import { addSenderSubscriber, type SenderResult } from '@/utils/newsletter/senderClient'
import { senderConfig } from '@/utils/newsletter/senderConfig'

type SubscribeResult = SenderResult | { status: 'unconfigured' }

export const subscribeFromForm = async (email: string): Promise<SubscribeResult> =>
  senderConfig === undefined
    ? { status: 'unconfigured' }
    : addSenderSubscriber(senderConfig.token, {
        email,
        groupId: senderConfig.pendingGroupId,
        source: 'formular',
        consentAt: new Date(),
      })

export const subscribeFromOrder = async (email: string): Promise<SubscribeResult> =>
  senderConfig === undefined
    ? { status: 'unconfigured' }
    : addSenderSubscriber(senderConfig.token, {
        email,
        groupId: senderConfig.confirmedGroupId,
        source: 'objednavka',
        consentAt: new Date(),
      })

import type { Client } from '@notionhq/client'

export type NotionTransport = Pick<Client, 'request'>

export type NotionConfig = {
  transport: NotionTransport
  ordersDatabaseId: string
  itemsDatabaseId: string
  stockDatabaseId: string
}

export const NOTION_TIMEOUT_MS = 8000

const RETRY_DELAY_MS = 400

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })

export const retryOnce = async <T>(operation: () => Promise<T>): Promise<T> => {
  try {
    return await operation()
  } catch {
    await wait(RETRY_DELAY_MS)
    return operation()
  }
}

export const describeError = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error'

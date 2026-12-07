import type { Client } from '@notionhq/client'

export type NotionTransport = Pick<Client, 'request'>

export type NotionConfig = {
  transport: NotionTransport
  ordersDatabaseId: string
  itemsDatabaseId: string
  stockDatabaseId: string
}

export const NOTION_TIMEOUT_MS = 6000

export const NOTION_DEADLINE_MS = 50_000

const RETRY_DELAY_MS = 1500

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })

export const retryOnce = async <T>(
  operation: () => Promise<T>,
  delayMs = RETRY_DELAY_MS,
): Promise<T> => {
  try {
    return await operation()
  } catch {
    await wait(delayMs)
    return operation()
  }
}

export const describeError = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error'

export const withDeadline = <T>(operation: Promise<T>, ms: number): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Notion deadline of ${String(ms)} ms exceeded`))
    }, ms)
    operation.then(resolve, reject).finally(() => {
      clearTimeout(timer)
    })
  })

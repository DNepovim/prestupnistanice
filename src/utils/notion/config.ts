import {
  NOTION_ITEMS_DATABASE_ID,
  NOTION_ORDERS_DATABASE_ID,
  NOTION_STOCK_DATABASE_ID,
  NOTION_TOKEN,
} from 'astro:env/server'
import { Client } from '@notionhq/client'

import { NOTION_TIMEOUT_MS, type NotionConfig } from '@/utils/notion/transport'

const NOTION_VERSION = '2022-06-28'

const createConfig = (): NotionConfig | undefined =>
  NOTION_TOKEN &&
  NOTION_ORDERS_DATABASE_ID &&
  NOTION_ITEMS_DATABASE_ID &&
  NOTION_STOCK_DATABASE_ID
    ? {
        transport: new Client({
          auth: NOTION_TOKEN,
          notionVersion: NOTION_VERSION,
          timeoutMs: NOTION_TIMEOUT_MS,
          retry: false,
        }),
        ordersDatabaseId: NOTION_ORDERS_DATABASE_ID,
        itemsDatabaseId: NOTION_ITEMS_DATABASE_ID,
        stockDatabaseId: NOTION_STOCK_DATABASE_ID,
      }
    : undefined

export const notionConfig = createConfig()

import type { AstroUserConfig } from 'astro'
import { envField } from 'astro/config'

export const envConfig = {
  schema: {
    SITE_URL: envField.string({
      context: 'server',
      access: 'public',
      default: 'http://localhost:4321',
    }),
    VERCEL_URL: envField.string({
      context: 'server',
      access: 'public',
      optional: true,
    }),
    ENV_NAME: envField.string({
      context: 'server',
      access: 'public',
      default: 'staging',
    }),
    GOOGLE_SITE_VERIFICATION: envField.string({
      context: 'server',
      access: 'public',
      optional: true,
    }),
    BING_SITE_VERIFICATION: envField.string({
      context: 'server',
      access: 'public',
      optional: true,
    }),
    SEZNAM_SITE_VERIFICATION: envField.string({
      context: 'server',
      access: 'public',
      optional: true,
    }),
    NOTION_TOKEN: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    NOTION_ORDERS_DATABASE_ID: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    NOTION_ITEMS_DATABASE_ID: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    NOTION_STOCK_DATABASE_ID: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    NOTION_WEBHOOK_VERIFICATION_TOKEN: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    PICKUP_MANAGER_EMAILS: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    SENDER_API_TOKEN: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    RESEND_API_KEY: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    SENDER_PENDING_GROUP_ID: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    SENDER_CONFIRMED_GROUP_ID: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    SENTRY_DSN: envField.string({
      context: 'server',
      access: 'secret',
      optional: true,
    }),
    UMAMI_SITE_ID: envField.string({
      context: 'client',
      access: 'public',
      optional: true,
    }),
  },
} as const satisfies AstroUserConfig['env']

import type { KnipConfig } from 'knip'

export default {
  astro: {
    config: ['astro.config.{js,cjs,mjs,ts,mts}'],
    entry: [
      'src/content/config.ts',
      'src/pages/**/*.{astro,mdx,ts}',
      '!src/pages/**/_*',
      '!src/pages/**/_*/**',
      'src/content/**/*.mdx',
    ],
    project: ['src/**/*'],
  },
  entry: ['middleware.ts', 'email/*.mjs', 'e2e/*.spec.ts', 'e2e/serve.ts'],
  project: ['src/**/*', 'e2e/**/*.ts'],
  ignoreIssues: {
    'src/stores/cart.ts': ['exports'],
    'src/components/EventCard.astro': ['files'],
  },
  ignoreDependencies: [
    '@iconify-json/ph',
    '@fontsource/alegreya',
    'eslint-plugin-jsx-a11y',
  ],
} satisfies KnipConfig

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
  entry: ['middleware.ts', 'email/*.mjs'],
  project: ['src/**/*'],
  ignoreIssues: {
    'src/stores/cart.ts': ['exports'],
    'src/components/EventCard.astro': ['files'],
  },
  ignoreDependencies: ['@iconify-json/ph', 'eslint-plugin-jsx-a11y'],
} satisfies KnipConfig

import { fixTypos } from 'typopo'

import { routes } from '@/routes'

export type Lang = 'cs' | 'en' | 'de'

const TYPOPO_LOCALES = {
  cs: 'cs',
  en: 'en-us',
  de: 'de-de',
} as const satisfies Record<Lang, string>

export const typo = (text: string, lang: Lang) => fixTypos(text, TYPOPO_LOCALES[lang])

export const ABOUT_ALTERNATES: { lang: Lang; href: string }[] = [
  { lang: 'cs', href: routes.about() },
  { lang: 'en', href: routes.english() },
  { lang: 'de', href: routes.german() },
]

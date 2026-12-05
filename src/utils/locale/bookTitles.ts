import type { Lang } from '@/utils/locale/lang'

const bookTitleTranslations: Record<Lang, Record<string, string>> = {
  cs: {},
  en: {
    'ta-moje-realita': 'That Reality of Mine',
    postdejiny: 'Post-History',
    tati: 'Daddy!',
    'elixir-neviditelnosti': 'The Elixir of Invisibility',
  },
  de: {
    'ta-moje-realita': 'Diese meine Wirklichkeit',
    postdejiny: 'Nachgeschichte',
    tati: 'Papa!',
    'elixir-neviditelnosti': 'Das Elixier der Unsichtbarkeit',
  },
}

export const getBookTitle = (slug: string, title: string, lang: Lang) => {
  const translation = bookTitleTranslations[lang][slug]
  return translation === undefined ? title : `${title} (${translation})`
}

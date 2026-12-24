import corentinText from '@/content/translations/corentin-tout-sur-votre-auteur-prefere.txt?raw'

export type BrochureTranslation = {
  title: string
  text: string
  originalUrl: string
  originalLabel: string
}

const TRANSLATIONS: Partial<Record<string, BrochureTranslation>> = {
  'philippe-corentin': {
    title: 'Philippe Corentin – Tout sur votre auteur préféré (český překlad)',
    text: corentinText,
    originalUrl:
      'https://www.ecoledesloisirs.fr/sites/default/files/auteurs_pdf/12883.pdf',
    originalLabel:
      "Philippe Corentin – Tout sur votre auteur préféré, l'école des loisirs, 2012 (PDF)",
  },
}

export const getBrochureTranslation = (authorSlug: string) => TRANSLATIONS[authorSlug]

export const splitParagraphs = (text: string) => text.split('\n\n')

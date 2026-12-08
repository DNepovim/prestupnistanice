export const rolesMap: Record<
  string,
  {
    perfect: { male: string; female: string }
    imperfect: { male: string; female: string }
  }
> = {
  eventAuthor: {
    perfect: { male: 'autor', female: 'autorka' },
    imperfect: { male: 'autor', female: 'autorka' },
  },
  guest: {
    perfect: { male: 'host', female: 'hostka' },
    imperfect: { male: 'host', female: 'hostka' },
  },
  author: {
    perfect: { male: 'napsal', female: 'napsala' },
    imperfect: { male: 'píše', female: 'píše' },
  },
  translate: {
    perfect: { male: 'přeložil', female: 'přeložila' },
    imperfect: { male: 'překládá', female: 'překládá' },
  },
  editor: {
    perfect: { male: 'redigoval', female: 'redigovala' },
    imperfect: { male: 'rediguje', female: 'rediguje' },
  },
  supereditor: {
    perfect: { male: 'odpovědně redigoval', female: 'odpovědně redigovala' },
    imperfect: { male: 'odpovědně rediguje', female: 'odpovědně rediguje' },
  },
  illustration: {
    perfect: { male: 'ilustroval', female: 'ilustrovala' },
    imperfect: { male: 'ilustruje', female: 'ilustruje' },
  },
  cover: {
    perfect: { male: 'obálku navrhl', female: 'obálku navrhla' },
    imperfect: { male: 'navrhuje obálky', female: 'navrhuje obálky' },
  },
  typesetting: {
    perfect: { male: 'vysázel', female: 'vysázela' },
    imperfect: { male: 'sází', female: 'sází' },
  },
  reviewer: {
    perfect: { male: 'recenzoval', female: 'recenzovala' },
    imperfect: { male: 'píše recenze', female: 'píše recenze' },
  },
  corrector: {
    perfect: { male: 'korigoval', female: 'korigovala' },
    imperfect: { male: 'dělá korektury', female: 'dělá korektury' },
  },
  consultation: {
    perfect: { male: 'konzultoval', female: 'konzultovala' },
    imperfect: { male: 'konzultuje', female: 'konzultuje' },
  },
}

export const ROLE_ORDER = [
  'author',
  'translate',
  'editor',
  'supereditor',
  'reviewer',
  'consultation',
  'corrector',
  'typesetting',
  'cover',
  'illustration',
] as const

export type RoleKey = (typeof ROLE_ORDER)[number]

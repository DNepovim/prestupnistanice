import type { CollectionEntry } from 'astro:content'

import { pluralize } from '@/utils/pluralize'
import { rolesMap, type RoleKey } from '@/utils/rolesMap'
import { tp } from '@/utils/tp'

type Gender = CollectionEntry<'author'>['data']['gender']

type RoleCount = {
  role: RoleKey
  count: number
}

type RoleSentenceItem = {
  role: RoleKey
  text: string
  separator: string
}

const NON_BREAKING_SPACE = '\u00a0'
const BOOKS = ['knihu', 'knihy', 'knih'] as const
const BOOKS_DATIVE = ['knize', 'knihám', 'knihám'] as const

const COVER_PHRASES = {
  male: 'navrhl obálku',
  female: 'navrhla obálku',
} as const satisfies Record<Gender, string>

const getRolePhrase = (role: RoleKey, gender: Gender) =>
  role === 'cover' ? COVER_PHRASES[gender] : (rolesMap[role]?.perfect[gender] ?? '')

const getRoleNouns = (role: RoleKey) => (role === 'cover' ? BOOKS_DATIVE : BOOKS)

const glueWords = (text: string) => text.replaceAll(' ', NON_BREAKING_SPACE)

const capitalizeFirst = (text: string) =>
  text.charAt(0).toLocaleUpperCase('cs') + text.slice(1)

const getSeparator = (index: number, total: number) => {
  if (index === 0) {
    return ''
  }
  return index === total - 1 ? ` a${NON_BREAKING_SPACE}` : ', '
}

export const getRoleHeading = (role: RoleKey, gender: Gender, count: number) =>
  tp(
    capitalizeFirst(
      `${glueWords(getRolePhrase(role, gender))} ${pluralize(count, getRoleNouns(role), NON_BREAKING_SPACE)}`,
    ),
  )

export const getRoleSentence = (roles: RoleCount[], gender: Gender): RoleSentenceItem[] =>
  roles.map(({ role, count }, index) => {
    const verb = glueWords(getRolePhrase(role, gender))
    const amount = pluralize(count, getRoleNouns(role), NON_BREAKING_SPACE)
    const isLastOfMany = roles.length > 1 && index === roles.length - 1
    const text = isLastOfMany
      ? `${amount}${NON_BREAKING_SPACE}${verb}`
      : `${verb}${NON_BREAKING_SPACE}${amount}`
    return {
      role,
      text: tp(index === 0 ? capitalizeFirst(text) : text),
      separator: getSeparator(index, roles.length),
    }
  })

export const getRoleLabel = (role: RoleKey, gender: Gender) =>
  tp(capitalizeFirst(glueWords(getRolePhrase(role, gender))))

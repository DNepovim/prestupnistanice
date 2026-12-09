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
  joiner: string
  trailing: string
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

const getJoiner = (index: number, total: number) =>
  total > 1 && index === total - 1 ? `a${NON_BREAKING_SPACE}` : ''

const getTrailing = (index: number, total: number) => (index < total - 2 ? ',' : '')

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
      joiner: getJoiner(index, roles.length),
      trailing: getTrailing(index, roles.length),
    }
  })

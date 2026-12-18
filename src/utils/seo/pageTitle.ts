import { PUBLISHER } from '@/consts'
import { typo, type Lang } from '@/utils/locale/lang'

const HOME_TITLE = `${PUBLISHER.name} – rodinné knižní nakladatelství`
const MAX_TITLE_LENGTH = 70

export const getPageTitle = (siteTitle: string | undefined, lang: Lang = 'cs') => {
  if (siteTitle === undefined) {
    return HOME_TITLE
  }
  const branded = typo(`${siteTitle} | ${PUBLISHER.name}`, lang)
  return branded.length > MAX_TITLE_LENGTH ? typo(siteTitle, lang) : branded
}

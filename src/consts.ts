export const DEFAULT_PAGE_TINT_ALPHA = 70
export const SOFT_TINT_ALPHA = 15
export const FALLBACK_COLOR_FIRST = '#434991'
export const FALLBACK_COLOR_SECOND = '#e7d14c'
export const TIME_ZONE = 'Europe/Prague'
export const FACEBOOK_PAGE_URL = 'https://www.facebook.com/knihyprestupnistanice'
export const NEW_WINDOW_NOTE = '(otevře se v novém okně)'
export const CONTACT_EMAIL = 'fira@knihyps.cz'
export const SHOP_EMAIL = 'ranzir@knihyps.cz'
export const OWNER_ALERT_EMAIL = 'jakub.skalak@knihyps.cz'
export const DISPUTE_RESOLUTION_URL = 'https://adr.coi.cz/cs'
export const BANK_ACCOUNT = '311384478/0300'
export const PAYMENT_SHOP_LABEL = 'Přestupní stanice eshop'
export const BILLING = {
  name: 'Jakub Skalák',
  ico: '04569555',
  street: 'Slovany 2754/5',
  city: '276 01 Mělník',
} as const
export const PUBLISHER = {
  name: 'Přestupní stanice',
  ico: BILLING.ico,
  streetAddress: 'Slovany 2754/5',
  addressLocality: 'Mělník',
  postalCode: '276 01',
  addressCountry: 'CZ',
  logoPath: '/logo-prestupni-stanice.svg',
  sameAs: [FACEBOOK_PAGE_URL],
} as const

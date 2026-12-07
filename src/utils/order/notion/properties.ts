import type { DeliveryId, PaymentId } from '@/configs/shipping'

export const ORDER_PROPERTIES = {
  number: 'Číslo objednávky',
  status: 'Stav',
  name: 'Jméno',
  email: 'E-mail',
  phone: 'Telefon',
  delivery: 'Doprava',
  handover: 'Místo převzetí',
  payment: 'Platba',
  total: 'Celkem',
  booksTotal: 'Cena knih',
  invoice: 'Fakturace',
  company: 'Firma',
  ico: 'IČO',
  dic: 'DIČ',
  address: 'Adresa',
  note: 'Poznámka',
  key: 'Klíč',
  newsletter: 'Newsletter',
} as const

export const ITEM_PROPERTIES = {
  title: 'Název',
  order: 'Objednávka',
  book: 'Kniha',
  count: 'Množství',
  unitPrice: 'Cena za kus',
} as const

export const STOCK_PROPERTIES = {
  slug: 'Slug',
  inStock: 'Skladem',
  availability: 'Dostupnost',
} as const

export const ORDER_STATUS_NEW = 'Nová'

export const DELIVERY_LABELS = {
  balikovna: 'Balíkovna – výdejna',
  'balikovna-adresa': 'Balíkovna na adresu',
  'osobni-prevzeti': 'Osobní převzetí',
} as const satisfies Record<DeliveryId, string>

export const PAYMENT_LABELS = {
  prevodem: 'Převodem',
  dobirkou: 'Dobírkou',
  hotovost: 'Hotově',
} as const satisfies Record<PaymentId, string>

export const AVAILABILITY_LABELS = {
  dostupné: 'available',
  'poslední kusy': 'low',
  vyprodáno: 'soldOut',
} as const

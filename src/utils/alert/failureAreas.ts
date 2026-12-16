export const FAILURE_AREAS = {
  'order-store': 'Zápis objednávky',
  'order-email-customer': 'E-mail zákazníkovi k objednávce',
  'order-email-notice': 'Oznámení o objednávce',
  'order-email-manager': 'E-mail správci výdejního místa',
  'order-status-email': 'Stavový e-mail',
  'order-status-mark': 'Označení odeslaného stavu',
  'order-status-read': 'Čtení objednávky z Notionu',
  newsletter: 'Přihlášení k odběru',
  stock: 'Načtení skladu',
} as const

export type FailureArea = keyof typeof FAILURE_AREAS

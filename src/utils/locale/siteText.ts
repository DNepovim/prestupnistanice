import { NEW_WINDOW_NOTE } from '@/consts'
import type { Lang } from '@/utils/locale/lang'

type SiteText = {
  skipLink: string
  mainNavigation: string
  booksLink: string
  authorsLink: string
  aboutLink: string
  eventsLink: string
  newsLink: string
  menuButton: string
  searchButton: string
  brandLabel: string
  newWindowNote: string
  czechNote?: string
  newsletter: {
    inputLabel: string
    lead: string
    placeholder: string
    submit: string
    note: string
  }
  footer: {
    contentNavigation: string
    contentHeading: string
    termsNavigation: string
    termsHeading: string
    termsLink: string
    withdrawalLink: string
    complaintsLink: string
    disputesLink: string
    languagesHeading: string
    privacyLink: string
    contactsHeading: string
    billingHeading: string
    billingName: string
    billingId: string
    billingAddress: string
    billingAccount: string
    billingVat: string
    billingVatValue: string
    imprintHeading: string
    distributionBefore: string
    distributionAfter: string
    fontsBefore: string
    fontsBetween: string
    typesetBefore: string
  }
}

export const siteText: Record<Lang, SiteText> = {
  cs: {
    skipLink: 'Přeskočit na obsah',
    mainNavigation: 'Hlavní navigace',
    booksLink: 'Naše knihy',
    authorsLink: 'Autoři',
    aboutLink: 'O nakladatelství',
    eventsLink: 'Události',
    newsLink: 'Novinky',
    menuButton: 'obsah',
    searchButton: 'Vyhledávání',
    brandLabel: 'Přestupní stanice, nakladatelství, úvodní stránka',
    newWindowNote: NEW_WINDOW_NOTE,
    newsletter: {
      inputLabel: 'E-mail pro odběr novinek',
      lead: 'Posílejte mi novinky z nakladatelství na',
      placeholder: 'váš e-mail',
      submit: 'Odeslat',
      note: 'Dozvíte se o každé nové knize. Odhlásit se můžete kdykoli.',
    },
    footer: {
      contentNavigation: 'Obsah webu',
      contentHeading: 'Obsah',
      termsNavigation: 'Podmínky',
      termsHeading: 'Podmínky',
      termsLink: 'Obchodní podmínky',
      withdrawalLink: 'Odstoupení od smlouvy',
      complaintsLink: 'Reklamace',
      disputesLink: 'Řešení sporů (ČOI)',
      languagesHeading: 'O nás v jiných jazycích',
      privacyLink: 'Zásady ochrany osobních údajů',
      contactsHeading: 'Kontakty',
      billingHeading: 'Fakturační údaje',
      billingName: 'Jméno',
      billingId: 'IČO',
      billingAddress: 'Sídlo',
      billingAccount: 'č.\u00a0ú.',
      billingVat: 'DPH',
      billingVatValue: 'Nejsme plátci',
      imprintHeading: 'Tiráž',
      distributionBefore: 'Naše knihy jsou dostupné v distribuci',
      distributionAfter: '.',
      fontsBefore: 'Web písmy',
      fontsBetween: 'a',
      typesetBefore: 'vysázel',
    },
  },
  en: {
    skipLink: 'Skip to content',
    mainNavigation: 'Main navigation',
    booksLink: 'Our books',
    authorsLink: 'Authors',
    aboutLink: 'About the publisher',
    eventsLink: 'Events',
    newsLink: 'News',
    menuButton: 'menu',
    searchButton: 'Search',
    brandLabel: 'Přestupní stanice, publisher, home page (CZ)',
    newWindowNote: '(opens in a new window)',
    czechNote: '(CZ)',
    newsletter: {
      inputLabel: 'Email address for the newsletter',
      lead: 'Send me news from the publisher at',
      placeholder: 'your email',
      submit: 'Send',
      note: 'You will hear about every new book. You can unsubscribe at any time.',
    },
    footer: {
      contentNavigation: 'Site contents',
      contentHeading: 'Contents',
      termsNavigation: 'Terms',
      termsHeading: 'Terms',
      termsLink: 'Terms and conditions',
      withdrawalLink: 'Withdrawal from the contract',
      complaintsLink: 'Complaints',
      disputesLink: 'Dispute resolution (Czech Trade Inspection)',
      languagesHeading: 'About us in other languages',
      privacyLink: 'Privacy policy',
      contactsHeading: 'Contact',
      billingHeading: 'Billing details',
      billingName: 'Name',
      billingId: 'Company ID',
      billingAddress: 'Address',
      billingAccount: 'Account',
      billingVat: 'VAT',
      billingVatValue: 'Not a VAT payer',
      imprintHeading: 'Imprint',
      distributionBefore: 'Our books are distributed by',
      distributionAfter: '.',
      fontsBefore: 'Website typefaces',
      fontsBetween: 'and',
      typesetBefore: 'typeset by',
    },
  },
  de: {
    skipLink: 'Zum Inhalt springen',
    mainNavigation: 'Hauptnavigation',
    booksLink: 'Unsere Bücher',
    authorsLink: 'Autoren',
    aboutLink: 'Über den Verlag',
    eventsLink: 'Veranstaltungen',
    newsLink: 'Neuigkeiten',
    menuButton: 'Menü',
    searchButton: 'Suche',
    brandLabel: 'Přestupní stanice, Verlag, Startseite (CZ)',
    newWindowNote: '(öffnet sich in einem neuen Fenster)',
    czechNote: '(CZ)',
    newsletter: {
      inputLabel: 'E-Mail-Adresse für den Newsletter',
      lead: 'Schicken Sie mir Neuigkeiten des Verlags an',
      placeholder: 'Ihre E-Mail',
      submit: 'Absenden',
      note: 'Sie erfahren von jedem neuen Buch. Abmelden können Sie sich jederzeit.',
    },
    footer: {
      contentNavigation: 'Inhalt der Website',
      contentHeading: 'Inhalt',
      termsNavigation: 'Bedingungen',
      termsHeading: 'Bedingungen',
      termsLink: 'AGB',
      withdrawalLink: 'Widerruf',
      complaintsLink: 'Reklamation',
      disputesLink: 'Streitbeilegung (ČOI)',
      languagesHeading: 'Über uns in anderen Sprachen',
      privacyLink: 'Datenschutzerklärung',
      contactsHeading: 'Kontakt',
      billingHeading: 'Rechnungsangaben',
      billingName: 'Name',
      billingId: 'IČO',
      billingAddress: 'Sitz',
      billingAccount: 'Konto',
      billingVat: 'USt.',
      billingVatValue: 'Nicht umsatzsteuerpflichtig',
      imprintHeading: 'Impressum',
      distributionBefore: 'Unsere Bücher erhalten Sie im Vertrieb von',
      distributionAfter: '.',
      fontsBefore: 'Website-Schriften',
      fontsBetween: 'und',
      typesetBefore: 'gesetzt von',
    },
  },
}

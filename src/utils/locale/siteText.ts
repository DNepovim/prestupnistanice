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
  conditions: {
    title: string
    description: string
    documents: {
      terms: { title: string; description: string }
      withdrawal: { title: string; description: string }
      complaints: { title: string; description: string }
      privacy: { title: string; description: string }
      disputes: { title: string; description: string }
    }
  }
  newsletter: {
    inputLabel: string
    lead: string
    placeholder: string
    submit: string
    sending: string
    note: string
    privacyLink: string
    success: string
    invalidEmail: string
    error: string
    unavailable: string
  }
  footer: {
    contentNavigation: string
    contentHeading: string
    termsNavigation: string
    termsHeading: string
    termsLink: string
    languagesHeading: string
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
    conditions: {
      title: 'Podmínky',
      description:
        'Přehled právních dokumentů nakladatelství Přestupní stanice: obchodní podmínky, reklamace, odstoupení od smlouvy a ochrana osobních údajů.',
      documents: {
        terms: {
          title: 'Všeobecné obchodní podmínky',
          description: 'Pravidla nákupu v našem e-shopu, ceny, platba a dodání.',
        },
        withdrawal: {
          title: 'Vzorový formulář pro odstoupení od smlouvy',
          description:
            'Formulář, kterým můžete do čtrnácti dnů od převzetí odstoupit od smlouvy.',
        },
        complaints: {
          title: 'Reklamační řád',
          description:
            'Jak postupovat, když je zboží poškozené nebo neodpovídá objednávce.',
        },
        privacy: {
          title: 'Zásady ochrany osobních údajů',
          description: 'Jaké osobní údaje zpracováváme, proč a jaká máte práva.',
        },
        disputes: {
          title: 'Řešení sporů (ČOI)',
          description:
            'Mimosoudní řešení spotřebitelských sporů u České obchodní inspekce.',
        },
      },
    },
    newsletter: {
      inputLabel: 'E-mail pro odběr novinek',
      lead: 'Posílejte mi novinky z nakladatelství na',
      placeholder: 'váš e-mail',
      submit: 'Odeslat',
      sending: 'Odesílám…',
      note: 'Odesláním souhlasíte se zasíláním novinek z nakladatelství. Odhlásit se můžete kdykoli.',
      privacyLink: 'Zásady ochrany osobních údajů',
      success: 'Zkontrolujte schránku a potvrďte odběr.',
      invalidEmail: 'Zadejte prosím platný e-mail.',
      error: 'Přihlášení se nepodařilo. Zkuste to prosím za chvíli.',
      unavailable: 'Přihlášení k odběru je teď nedostupné. Zkuste to prosím později.',
    },
    footer: {
      contentNavigation: 'Obsah webu',
      contentHeading: 'Obsah',
      termsNavigation: 'Podmínky',
      termsHeading: 'Podmínky',
      termsLink: 'Podmínky',
      languagesHeading: 'O nás v jiných jazycích',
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
    conditions: {
      title: 'Terms',
      description:
        'Legal documents of the Přestupní stanice publisher: terms and conditions, complaints, withdrawal from the contract and privacy policy.',
      documents: {
        terms: {
          title: 'Terms and conditions',
          description: 'Rules for buying in our shop, prices, payment and delivery.',
        },
        withdrawal: {
          title: 'Withdrawal form',
          description:
            'A form for withdrawing from the contract within fourteen days of receipt.',
        },
        complaints: {
          title: 'Complaints procedure',
          description: 'What to do when goods are damaged or differ from your order.',
        },
        privacy: {
          title: 'Privacy policy',
          description: 'Which personal data we process, why, and what rights you have.',
        },
        disputes: {
          title: 'Dispute resolution (Czech Trade Inspection)',
          description:
            'Out-of-court resolution of consumer disputes at the Czech Trade Inspection.',
        },
      },
    },
    newsletter: {
      inputLabel: 'Email address for the newsletter',
      lead: 'Send me news from the publisher at',
      placeholder: 'your email',
      submit: 'Send',
      sending: 'Sending…',
      note: 'By submitting, you agree to receive news from the publisher. You can unsubscribe at any time.',
      privacyLink: 'Privacy policy (in Czech)',
      success: 'Check your inbox and confirm your subscription.',
      invalidEmail: 'Please enter a valid email address.',
      error: 'Subscribing failed. Please try again in a moment.',
      unavailable: 'Subscribing is unavailable right now. Please try again later.',
    },
    footer: {
      contentNavigation: 'Site contents',
      contentHeading: 'Contents',
      termsNavigation: 'Terms',
      termsHeading: 'Terms',
      termsLink: 'Terms',
      languagesHeading: 'About us in other languages',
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
    conditions: {
      title: 'Bedingungen',
      description:
        'Rechtliche Dokumente des Verlags Přestupní stanice: AGB, Reklamation, Widerruf des Vertrags und Datenschutzerklärung.',
      documents: {
        terms: {
          title: 'Allgemeine Geschäftsbedingungen',
          description:
            'Regeln für den Einkauf in unserem Shop, Preise, Zahlung und Lieferung.',
        },
        withdrawal: {
          title: 'Widerrufsformular',
          description:
            'Formular für den Widerruf des Vertrags innerhalb von vierzehn Tagen nach Erhalt.',
        },
        complaints: {
          title: 'Reklamationsordnung',
          description:
            'Was zu tun ist, wenn die Ware beschädigt ist oder nicht der Bestellung entspricht.',
        },
        privacy: {
          title: 'Datenschutzerklärung',
          description:
            'Welche personenbezogenen Daten wir verarbeiten, warum und welche Rechte Sie haben.',
        },
        disputes: {
          title: 'Streitbeilegung (ČOI)',
          description:
            'Außergerichtliche Beilegung von Verbraucherstreitigkeiten bei der tschechischen Handelsinspektion.',
        },
      },
    },
    newsletter: {
      inputLabel: 'E-Mail-Adresse für den Newsletter',
      lead: 'Schicken Sie mir Neuigkeiten des Verlags an',
      placeholder: 'Ihre E-Mail',
      submit: 'Absenden',
      sending: 'Wird gesendet…',
      note: 'Mit dem Absenden stimmen Sie dem Empfang von Neuigkeiten des Verlags zu. Abmelden können Sie sich jederzeit.',
      privacyLink: 'Datenschutzerklärung (auf Tschechisch)',
      success: 'Prüfen Sie Ihr Postfach und bestätigen Sie die Anmeldung.',
      invalidEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
      error:
        'Die Anmeldung ist fehlgeschlagen. Bitte versuchen Sie es gleich noch einmal.',
      unavailable:
        'Die Anmeldung ist derzeit nicht verfügbar. Bitte versuchen Sie es später noch einmal.',
    },
    footer: {
      contentNavigation: 'Inhalt der Website',
      contentHeading: 'Inhalt',
      termsNavigation: 'Bedingungen',
      termsHeading: 'Bedingungen',
      termsLink: 'Bedingungen',
      languagesHeading: 'Über uns in anderen Sprachen',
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

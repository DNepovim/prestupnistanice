import { CATEGORIES, routes, type CategoryKey } from '@/routes'
import type { Lang } from '@/utils/locale/lang'
import { rolesMap } from '@/utils/rolesMap'

type PluralForms = readonly [string, string, string]

type AboutText = {
  title: string
  description: string
  body: string | undefined
  conjunction: string
  timelineLabel: string
  foundingEvent: string
  firstBookEvent: (title: string) => string
  firstCategoryBookEvent: (category: CategoryKey, title: string) => string
  boardHeading: string
  collaboratorsHeading: string
  supportersHeading: string
  sheetSlugs: { text: string; people: string; sponsors: string }
  plurals: {
    years: PluralForms
    books: PluralForms
    authors: PluralForms
    collaborators: PluralForms
  }
  roles: Record<string, string>
  personDescriptions: Record<string, string>
  sponsors: {
    culture: string
    goethe: string
    future: string
    fund: string
    familyPrefix: string
    familyName: string
  }
}

const csRoles = Object.fromEntries(
  Object.entries(rolesMap).map(([role, { imperfect }]) => [role, imperfect.male]),
)

const link = (label: string, href: string) => `[${label}](${href})`

const souček = routes.authors.detail('jiri-soucek')
const realita = routes.books.detail('ta-moje-realita')
const flusser = routes.authors.detail('vilem-flusser')
const buber = routes.authors.detail('martin-buber')
const lessing = routes.authors.detail('theodor-lessing')
const spitteler = routes.authors.detail('karl-spitteler')

const enCategories = {
  all: 'for everyone',
  forKids: 'for kids',
  philosophy: 'for philosophers',
  novel: 'for romantics',
  poetry: 'for poets',
} as const satisfies Record<CategoryKey, string>

const deCategories = {
  all: 'für alle',
  forKids: 'für Kinder',
  philosophy: 'für Philosophen',
  novel: 'für Romantiker',
  poetry: 'für Dichter',
} as const satisfies Record<CategoryKey, string>

const enBody = [
  `The origins of the publishing house **Přestupní stanice** (Transfer Station) are closely tied to original writing and to a theatre group that, for ten years, prepared and ran improvised performances and composed programmes of original texts. The group was first called **DS Naslouchání (“Listening”) and in 2005 renamed itself Přestupní stanice**, so that its name would say more clearly what it was striving for. From the very beginning it offered space to young, inspiring authors and interesting texts. This tendency already carried within it the need to preserve some of those texts in book form. The decisive impulse, however, came only with the premature death of one of the group's founders, ${link('Jiří Souček', souček)}, in whose honour ${link('a collection of his poems', realita)} was published.`,
  `After several years of silence, this impulse was taken up again. Among the enthusiasts who gathered around the publishing house, not least thanks to various regular events, ideas began to emerge for translations, above all of German authors. It was during this period that the publisher conceived its plan to translate the works of ${link('Vilém Flusser', flusser)}, ${link('Martin Buber', buber)}, ${link('Theodor Lessing', lessing)} and ${link('Karl Spitteler', spitteler)}. Although the publisher focuses primarily on valuable philosophical texts, other genres have gradually begun to appear as well, such as children's literature and novels. The publisher is also moving beyond its close ties to German-language authors, even though they remain its main focus.`,
  `In its publishing work, **Přestupní stanice** (Transfer Station) concentrates on **high-quality, non-commercial titles**. It therefore raises funds for its plans by applying for grants. Among its most frequent supporters are these institutions: ${link('Goethe-Institut', 'https://www.goethe.de/')}, ${link('Czech-German Future Fund', 'https://www.fondbudoucnosti.cz/')}, ${link('Ministry of Culture of the Czech Republic', 'https://www.mkcr.cz/')}.`,
].join('\n\n')

const deBody = [
  `Die Gründung des Verlags **Přestupní stanice** (Umsteigebahnhof) ist eng mit dem eigenen literarischen Schaffen und mit einer Theatergruppe verbunden, die zehn Jahre lang improvisierte Aufführungen und komponierte Programme aus eigenen Texten vorbereitete und spielte. Die Gruppe hieß zunächst **DS Naslouchání („Zuhören“) und benannte sich 2005 in Přestupní stanice um**, damit ihr Name deutlicher zeigt, was sie anstrebte. Von Anfang an bot sie jungen, inspirierenden Autoren und interessanten Texten Raum. Schon diese Neigung barg das Bedürfnis, manche Texte in Buchform zu bewahren. Den entscheidenden Anstoß gab jedoch erst der frühe Tod eines der Gründer der Gruppe, ${link('Jiří Souček', souček)}, zu dessen Gedenken ${link('ein Band mit seinen Gedichten', realita)} erschien.`,
  `Nach einigen Jahren der Pause wurde dieser Impuls wieder aufgegriffen. Im Kreis der Begeisterten, die sich nicht zuletzt dank verschiedener regelmäßiger Veranstaltungen um den Verlag scharten, entstanden Ideen für Übersetzungen, vor allem deutschsprachiger Autoren. In dieser Zeit entstand im Verlag der Plan, Werke von ${link('Vilém Flusser', flusser)}, ${link('Martin Buber', buber)}, ${link('Theodor Lessing', lessing)} und ${link('Karl Spitteler', spitteler)} zu übersetzen. Obwohl sich der Verlag vor allem auf wertvolle philosophische Texte konzentriert, zeigen sich nach und nach auch andere Genres, etwa Kinderliteratur und Romane. Der Verlag löst sich zudem von seiner engen Bindung an deutschsprachige Autoren, auch wenn sie weiterhin im Mittelpunkt stehen.`,
  `Der Verlag **Přestupní stanice** (Umsteigebahnhof) konzentriert sich in seinem Programm auf **hochwertige, nichtkommerzielle Titel**. Deshalb finanziert er seine Vorhaben über Förderanträge. Zu den häufigsten Förderern gehören diese Institutionen: ${link('Goethe-Institut', 'https://www.goethe.de/')}, ${link('Deutsch-Tschechischer Zukunftsfonds', 'https://www.fondbudoucnosti.cz/')}, ${link('Kulturministerium der Tschechischen Republik', 'https://www.mkcr.cz/')}.`,
].join('\n\n')

export const aboutText: Record<Lang, AboutText> = {
  cs: {
    title: 'O nakladatelství',
    description:
      'Přestupní stanice je rodinné nakladatelství nekomerčních titulů: filozofie, romány, poezie a knihy pro děti, s důrazem na překlady z němčiny.',
    body: undefined,
    conjunction: 'a',
    timelineLabel: 'Z historie',
    foundingEvent: 'Divadelní soubor DS Naslouchání se přejmenuje na Přestupní stanici',
    firstBookEvent: (title) => `Vychází první kniha: ${title}`,
    firstCategoryBookEvent: (category, title) =>
      `První kniha ${CATEGORIES[category].name}: ${title}`,
    boardHeading: 'Redakční rada',
    collaboratorsHeading: 'Spolupracují s námi',
    supportersHeading: 'Podporují nás',
    sheetSlugs: {
      text: 'o-nakladatelstvi.pdf',
      people: 'redakce_a_spolupracovnici.pdf',
      sponsors: 'podporovatele.pdf',
    },
    plurals: {
      years: ['rok', 'roky', 'let'],
      books: ['kniha', 'knihy', 'knih'],
      authors: ['autor', 'autoři', 'autorů'],
      collaborators: ['spolupracovník', 'spolupracovníci', 'spolupracovníků'],
    },
    roles: csRoles,
    personDescriptions: {},
    sponsors: {
      culture: 'Ministerstvo kultury ČR',
      goethe: 'Goethe-Institut',
      future: 'Česko-německý fond budoucnosti',
      fund: 'Státní fond kultury ČR',
      familyPrefix: 'manželé',
      familyName: 'Winklerovi',
    },
  },
  en: {
    title: 'About the publisher',
    description:
      'Přestupní stanice is a Czech publisher of non-commercial books: philosophy, novels, poetry and children’s books, with a focus on German translations.',
    body: enBody,
    conjunction: 'and',
    timelineLabel: 'History',
    foundingEvent:
      'The theatre group DS Naslouchání (“Listening”) renames itself Přestupní stanice (Transfer Station)',
    firstBookEvent: (title) => `First book published: ${title}`,
    firstCategoryBookEvent: (category, title) =>
      `First book ${enCategories[category]}: ${title}`,
    boardHeading: 'Editorial board',
    collaboratorsHeading: 'Working with us',
    supportersHeading: 'Our supporters',
    sheetSlugs: {
      text: 'about-the-publisher.pdf',
      people: 'editors_and_collaborators.pdf',
      sponsors: 'supporters.pdf',
    },
    plurals: {
      years: ['year', 'years', 'years'],
      books: ['book', 'books', 'books'],
      authors: ['author', 'authors', 'authors'],
      collaborators: ['collaborator', 'collaborators', 'collaborators'],
    },
    roles: {
      author: 'writes',
      translate: 'translates',
      editor: 'edits',
      supereditor: 'is the managing editor',
      illustration: 'illustrates',
      cover: 'designs covers',
      typesetting: 'typesets',
      reviewer: 'writes reviews',
      corrector: 'proofreads',
      consultation: 'consults',
    },
    personDescriptions: {
      'dominik-blaha': 'typesets, builds the website, is creative',
      'michaela-brabnikova': 'advises us',
      'jakub-skalak': 'edits, raises funds, holds the team together',
      'jakub-prochazka': 'photographs our books for the website',
      'jiri-floriancic': 'writes reviews and negotiates with partners',
      'petr-blaha': 'writes, translates, proofreads',
      'evzen-martinek': 'writes expert opinions',
    },
    sponsors: {
      culture: 'Ministry of Culture of the Czech Republic',
      goethe: 'Goethe-Institut',
      future: 'Czech-German Future Fund',
      fund: 'State Culture Fund of the Czech Republic',
      familyPrefix: 'Mr. and Mrs.',
      familyName: 'Winkler',
    },
  },
  de: {
    title: 'Über den Verlag',
    description:
      'Přestupní stanice ist ein tschechischer Verlag nichtkommerzieller Bücher: Philosophie, Romane, Lyrik und Kinderbücher, mit Schwerpunkt auf Übersetzungen.',
    body: deBody,
    conjunction: 'und',
    timelineLabel: 'Geschichte',
    foundingEvent:
      'Das Theaterensemble DS Naslouchání („Zuhören“) benennt sich in Přestupní stanice (Umsteigebahnhof) um',
    firstBookEvent: (title) => `Erstes Buch erscheint: ${title}`,
    firstCategoryBookEvent: (category, title) =>
      `Erstes Buch ${deCategories[category]}: ${title}`,
    boardHeading: 'Redaktionsrat',
    collaboratorsHeading: 'Unsere Mitwirkenden',
    supportersHeading: 'Unsere Förderer',
    sheetSlugs: {
      text: 'ueber_den_verlag.pdf',
      people: 'redaktion_und_mitwirkende.pdf',
      sponsors: 'foerderer.pdf',
    },
    plurals: {
      years: ['Jahr', 'Jahre', 'Jahre'],
      books: ['Buch', 'Bücher', 'Bücher'],
      authors: ['Autor', 'Autoren', 'Autoren'],
      collaborators: ['Mitwirkender', 'Mitwirkende', 'Mitwirkende'],
    },
    roles: {
      author: 'schreibt',
      translate: 'übersetzt',
      editor: 'redigiert',
      supereditor: 'verantwortet die Redaktion',
      illustration: 'illustriert',
      cover: 'gestaltet Umschläge',
      typesetting: 'übernimmt den Satz',
      reviewer: 'schreibt Rezensionen',
      corrector: 'korrigiert',
      consultation: 'berät',
    },
    personDescriptions: {
      'dominik-blaha': 'setzt, baut die Website, ist kreativ',
      'michaela-brabnikova': 'berät uns',
      'jakub-skalak': 'redigiert, wirbt Fördermittel ein, hält das Team zusammen',
      'jakub-prochazka': 'fotografiert unsere Bücher für die Website',
      'jiri-floriancic': 'schreibt Rezensionen und verhandelt mit Partnern',
      'petr-blaha': 'schreibt, übersetzt, korrigiert',
      'evzen-martinek': 'schreibt Gutachten',
    },
    sponsors: {
      culture: 'Kulturministerium der Tschechischen Republik',
      goethe: 'Goethe-Institut',
      future: 'Deutsch-Tschechischer Zukunftsfonds',
      fund: 'Staatlicher Kulturfonds der Tschechischen Republik',
      familyPrefix: 'Ehepaar',
      familyName: 'Winkler',
    },
  },
}

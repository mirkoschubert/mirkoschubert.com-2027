import type { Locale } from '@/config/locales'

const de = {
  claim:
    'Ich entwickle Software, mache Musik, fotografiere und schreibe. Jede Tür führt in einen eigenen Raum.',
  areas: 'Bereiche',
  menu: 'Menü',
  closeMenu: 'Schließen',
  skip: 'Zum Inhalt springen',
  lightOn: 'Licht an',
  lightOff: 'Licht aus',
  switchLanguage: 'Switch to English',
  switchLanguageHint: 'English on mirkoschubert.com',
  nextDoor: 'Weiter zu',
  commissions: 'Ausgewählte Aufträge nehme ich an. Meld dich gerne.',
  notFound: 'Nicht gefunden',
  notFoundText: 'Diese Seite gibt es nicht.',
  toStart: 'Zur Startseite',
  textPending: 'Der Text folgt.',
  counts: {
    development: 'Projekte',
    music: 'Titel',
    photography: 'Fotos',
    writing: 'Texte',
    journalism: 'Artikel'
  } as Record<string, string>,
  doors: {
    projects: 'eigene und Aufträge',
    latestTrack: (title: string) => `zuletzt "${title}"`,
    photos: 'bald deutlich mehr',
    writing: 'Gedichte und Flash Fiction',
    articles: (from: string, to: string) => `von ${from} bis ${to}`
  },
  projects: {
    heading: (year: number) => `Alle Projekte seit ${year}`,
    filter: 'Projekte filtern',
    filters: {
      all: 'Alle',
      client: 'Aufträge',
      personal: 'Eigenes',
      openSource: 'Open Source'
    },
    client: 'Auftrag',
    personal: 'Eigenes Projekt',
    personalOpenSource: 'Eigenes Projekt, Open Source',
    openWebsite: 'Website ansehen',
    openArchive: 'Im Web Archive ansehen',
    openGitHub: 'Auf GitHub ansehen',
    openNpm: 'Auf npm ansehen'
  },
  showcase: {
    label: 'Projekt in Schichten',
    layers: [
      'Quelltext dieser Szene',
      'Raster',
      'Blöcke',
      'Linien',
      'Fertige Seite'
    ],
    next: 'Nächstes Projekt',
    putTogether: 'Zusammensetzen',
    takeApart: 'Zerlegen'
  }
}

type Texts = typeof de

const en: Texts = {
  claim:
    'I build software, make music, take photos and write. Every door leads to a room of its own.',
  areas: 'Areas',
  menu: 'Menu',
  closeMenu: 'Close',
  skip: 'Skip to content',
  lightOn: 'Lights on',
  lightOff: 'Lights off',
  switchLanguage: 'Auf Deutsch umschalten',
  switchLanguageHint: 'Deutsch auf mirkoschubert.de',
  nextDoor: 'On to',
  commissions: 'I take on selected commissions. Get in touch.',
  notFound: 'Not found',
  notFoundText: 'This page does not exist.',
  toStart: 'To the start page',
  textPending: 'The text will follow.',
  counts: {
    development: 'projects',
    music: 'tracks',
    photography: 'photos',
    writing: 'pieces',
    journalism: 'articles'
  },
  doors: {
    projects: 'my own and for clients',
    latestTrack: (title) => `latest "${title}"`,
    photos: 'many more soon',
    writing: 'poems and flash fiction',
    articles: (from, to) => `from ${from} to ${to}`
  },
  projects: {
    heading: (year) => `All projects since ${year}`,
    filter: 'Filter projects',
    filters: {
      all: 'All',
      client: 'Client work',
      personal: 'Personal',
      openSource: 'Open source'
    },
    client: 'Client work',
    personal: 'Personal project',
    personalOpenSource: 'Personal project, open source',
    openWebsite: 'Visit website',
    openArchive: 'View in the Web Archive',
    openGitHub: 'View on GitHub',
    openNpm: 'View on npm'
  },
  showcase: {
    label: 'Project in layers',
    layers: [
      'Source code of this scene',
      'Grid',
      'Blocks',
      'Lines',
      'Finished page'
    ],
    next: 'Next project',
    putTogether: 'Put together',
    takeApart: 'Take apart'
  }
}

export const texts: Record<Locale, Texts> = { de, en }

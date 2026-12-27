import type { Locale } from '@/config/locales'

/** Small numbers in headings are written out */
const numbers: Record<Locale, string[]> = {
  de: 'Keine Ein Zwei Drei Vier Fünf Sechs Sieben Acht Neun Zehn'.split(' '),
  en: 'No One Two Three Four Five Six Seven Eight Nine Ten'.split(' ')
}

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
  newTab: 'Öffnet in einem neuen Tab',
  commissions: 'Ausgewählte Aufträge nehme ich an. Meld dich gerne.',
  notFound: 'Nicht gefunden',
  notFoundText: 'Diese Seite gibt es nicht.',
  toStart: 'Zur Startseite',
  legal: {
    notice: 'Angaben gemäß §5 DDG',
    privacy: 'Was diese Website über dich erfährt, und was nicht.'
  },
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
  },
  piano: {
    label: 'Flügel',
    hint: 'Auf Abspielen drücken, dann spielen die Tasten den Titel mit. Du kannst sie auch selbst anschlagen.',
    play: 'Abspielen',
    pause: 'Anhalten',
    next: 'Nächster Titel',
    position: 'Stelle im Titel',
    /** Where the slider is, both as minutes and seconds */
    positionOf: '{now} von {all}',
    failed: 'Der Titel lässt sich gerade nicht abspielen.'
  },
  albums: {
    types: { single: 'Single', ep: 'EP', album: 'Album' },
    cover: (title: string) => `Cover von "${title}"`,
    from: (title: string, year: string) => `Aus "${title}", ${year}`,
    label: 'Meine Musik erscheint bei',
    labelNote: ', dem Label, das ich seit 2025 zusammen mit musikuss führe.',
    keysBy: 'Einzelne Tasten: Salamander Grand Piano von Alexander Holm,'
  },
  tray: {
    label: 'Entwicklerschale',
    hint: 'Beweg die Flüssigkeit, dann entwickelt sich der Abzug schneller.',
    next: 'Nächster Abzug'
  },
  gallery: {
    line: 'Zum Trocknen',
    lineHint: 'Die Leine lässt sich ziehen. Ein Klick nimmt ein Bild ab.',
    sheet: 'Kontaktbogen',
    sheetHint:
      'Jedes Jahr ein Streifen. In die leeren Felder kommen die nächsten Bilder.',
    photo: 'Foto',
    photos: 'Fotos',
    undated: 'Ohne Datum',
    takenWith: 'aufgenommen mit',
    close: 'Zurückhängen'
  },
  lamp: {
    label: 'Ein Anfang',
    readOn: 'Weiterlesen',
    another: 'Anderer Anfang'
  },
  reader: {
    label: 'Alle Texte',
    /** One text, several texts */
    kinds: {
      'flash-fiction': ['Flash Fiction', 'Flash Fictions'],
      poem: ['Gedicht', 'Gedichte'],
      essay: ['Essay', 'Essays'],
      note: ['Notiz', 'Notizen']
    },
    next: (title: string) => `Weiter mit "${title}"`
  },
  ticker: {
    label: 'Nachtredaktion',
    stop: 'Laufschrift anhalten',
    go: 'Weiterlaufen lassen'
  },
  clients: {
    heading: (count: number) => `${numbers.de[count] ?? count} Auftraggeber`,
    hint: 'Eine Zeile öffnen, um zu sehen, was ich dort geschrieben habe.',
    articles: (count: number) => `${count} Artikel`,
    period: (from: number, to: number) =>
      from === to ? `${from}` : `${from} bis ${to}`,
    none: 'Von hier ist noch kein Artikel verlinkt.'
  },
  lights: {
    label: 'Lichter',
    portrait: 'Gezeichnetes Porträt von Mirko Schubert',
    all: 'Jedes Licht steht für einen Raum. Klick eins an, dann bleibt nur dieses an.',
    one: 'Noch einmal anklicken, dann gehen die anderen wieder an.',
    goTo: (room: string) => `Zum Raum ${room}`
  },
  about: {
    bio: 'Etwas ausführlicher',
    timeline: 'Was wann entstanden ist',
    timelineHint:
      'Jeder Strich ist ein Eintrag auf dieser Website. Fahr drüber oder tipp ihn an, dann siehst du, welcher.',
    skills: 'Was ich kann',
    tools: 'Womit ich arbeite',
    /** One entry, several entries, by the English path of the room */
    entries: {
      development: ['Projekt', 'Projekte'],
      music: ['Titel', 'Titel'],
      photography: ['Foto', 'Fotos'],
      writing: ['Text', 'Texte'],
      journalism: ['Artikel', 'Artikel']
    } as Record<string, [one: string, several: string]>,
    since: (entries: string, year: number) => `${entries} seit ${year}`,
    between: (entries: string, from: number, to: number) =>
      `${entries}, ${from} bis ${to}`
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
  newTab: 'Opens in a new tab',
  commissions: 'I take on selected commissions. Get in touch.',
  notFound: 'Not found',
  notFoundText: 'This page does not exist.',
  toStart: 'To the start page',
  legal: {
    notice: 'Information under §5 of the German Digital Services Act (DDG)',
    privacy: 'What this website learns about you, and what it does not.'
  },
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
  },
  piano: {
    label: 'Grand piano',
    hint: 'Press play and the keys play the track along. You can strike them yourself, too.',
    play: 'Play',
    pause: 'Pause',
    next: 'Next track',
    position: 'Position in the track',
    positionOf: '{now} of {all}',
    failed: 'This track cannot be played right now.'
  },
  albums: {
    types: { single: 'Single', ep: 'EP', album: 'Album' },
    cover: (title) => `Cover of "${title}"`,
    from: (title, year) => `From "${title}", ${year}`,
    label: 'My music is released on',
    labelNote: ', the label I have been running with musikuss since 2025.',
    keysBy: 'Single keys: Salamander Grand Piano by Alexander Holm,'
  },
  tray: {
    label: 'Developing tray',
    hint: 'Stir the liquid and the print develops faster.',
    next: 'Next print'
  },
  gallery: {
    line: 'Hung up to dry',
    lineHint: 'Drag the line. Click a picture to take it down.',
    sheet: 'Contact sheet',
    sheetHint:
      'One strip per year. The next pictures go into the empty frames.',
    photo: 'photo',
    photos: 'photos',
    undated: 'Undated',
    takenWith: 'taken with',
    close: 'Hang it back'
  },
  lamp: {
    label: 'An opening',
    readOn: 'Read on',
    another: 'Another opening'
  },
  reader: {
    label: 'All texts',
    kinds: {
      'flash-fiction': ['Flash fiction', 'flash fictions'],
      poem: ['Poem', 'poems'],
      essay: ['Essay', 'essays'],
      note: ['Note', 'notes']
    },
    next: (title) => `Next: "${title}"`
  },
  ticker: {
    label: 'Night desk',
    stop: 'Stop the ticker',
    go: 'Let it run'
  },
  clients: {
    heading: (count) =>
      `${numbers.en[count] ?? count} ${count === 1 ? 'client' : 'clients'}`,
    hint: 'Open a row to see what I wrote there.',
    articles: (count) => `${count} ${count === 1 ? 'article' : 'articles'}`,
    period: (from, to) => (from === to ? `${from}` : `${from} to ${to}`),
    none: 'No articles linked from here yet.'
  },
  lights: {
    label: 'Lights',
    portrait: 'Drawn portrait of Mirko Schubert',
    all: 'Each light stands for a room. Click one to leave only that one on.',
    one: 'Click it again to switch the others back on.',
    goTo: (room) => `Go to ${room.toLowerCase()}`
  },
  about: {
    bio: 'The longer version',
    timeline: 'What was made when',
    timelineHint:
      'Each line is an entry on this website. Hover over one or tap it to see which.',
    skills: 'What I do',
    tools: 'What I work with',
    entries: {
      development: ['project', 'projects'],
      music: ['track', 'tracks'],
      photography: ['photo', 'photos'],
      writing: ['text', 'texts'],
      journalism: ['article', 'articles']
    },
    since: (entries, year) => `${entries} since ${year}`,
    between: (entries, from, to) => `${entries}, ${from} to ${to}`
  }
}

export const texts: Record<Locale, Texts> = { de, en }

import type { Localized } from './locales.ts'

export interface ThemedColor {
  dark: string
  light: string
}

export interface Palette {
  bg: ThemedColor
  fg?: ThemedColor
  muted?: ThemedColor
  line?: ThemedColor
}

export interface SitePage {
  /** Public address without the leading slash. The English one is also the folder below app/[locale]. */
  path: Localized
  name: Localized
  /** For search results and link previews */
  description: Localized
  palette: Palette
  /** Colour of the light in this room */
  light: string
}

export interface Room extends SitePage {
  /** Second colour of the light behind the door on the start page */
  lightDeep: string
  /** Stronger colour that tells the rooms apart where all of them meet */
  accent: ThemedColor
  /** Short text next to the title */
  intro?: Localized
}

/**
 * The only place where the rooms are listed. Navigation, doors, "next door",
 * routing and sitemap read from here, in this order.
 */
export const rooms: Room[] = [
  {
    path: { de: 'entwicklung', en: 'development' },
    name: { de: 'Entwicklung', en: 'Development' },
    description: {
      de: 'Websites und Software von Mirko Schubert: Aufträge mit WordPress und Breakdance, eigene Werkzeuge mit SvelteKit und Node.js, dazu Open Source.',
      en: 'Websites and software by Mirko Schubert: client work with WordPress and Breakdance, tools built with SvelteKit and Node.js, and open source.'
    },
    palette: { bg: { dark: '#070708', light: '#f4f4f4' } },
    light: '#dfe7f2',
    lightDeep: '#55606f',
    accent: { dark: '#5f86ff', light: '#2c55d6' },
    intro: {
      de: 'Für Aufträge meist WordPress mit Breakdance, für eigene Werkzeuge SvelteKit und Node.js. Jede Seite besteht aus mehr, als man sieht.',
      en: 'WordPress with Breakdance for most client work, SvelteKit and Node.js for my own tools. There is always more to a page than you can see.'
    }
  },
  {
    path: { de: 'musik', en: 'music' },
    name: { de: 'Musik', en: 'Music' },
    description: {
      de: 'Singles, eine EP und Alben von Mirko Schubert, von instrumentaler Klaviermusik bis zu eigenen Songs. Alle Titel lassen sich hier ganz anhören.',
      en: 'Singles, an EP and albums by Mirko Schubert, from instrumental piano music to original songs. Listen to every track in full.'
    },
    palette: { bg: { dark: '#060606', light: '#f1f0ee' } },
    light: '#ffa04f',
    lightDeep: '#14685c',
    accent: { dark: '#ff9b3f', light: '#b65300' }
  },
  {
    path: { de: 'fotografie', en: 'photography' },
    name: { de: 'Fotografie', en: 'Photography' },
    description: {
      de: 'Landschaft, Natur und Stadt: Fotos von Mirko Schubert, mit Aufnahmedatum und Kameraeinstellungen.',
      en: 'Landscape, nature and city: photos by Mirko Schubert, with the date they were taken and the camera settings.'
    },
    palette: {
      bg: { dark: '#180302', light: '#edece9' },
      fg: { dark: '#ffbfae', light: '#171314' },
      muted: { dark: '#ee8a74', light: '#5b5352' },
      line: { dark: '#6d1710', light: '#b9b3b0' }
    },
    light: '#ff4a2e',
    lightDeep: '#5c0c04',
    accent: { dark: '#ff4a34', light: '#c2230f' }
  },
  {
    path: { de: 'texte', en: 'writing' },
    name: { de: 'Texte', en: 'Writing' },
    description: {
      de: 'Gedichte und Flash Fiction von Mirko Schubert. Alle Texte stehen hier vollständig zum Lesen.',
      en: 'Poems and flash fiction by Mirko Schubert. Every text is here to read in full.'
    },
    palette: {
      bg: { dark: '#0c0a09', light: '#f2f1ee' },
      fg: { dark: '#f3ece1', light: '#191713' },
      muted: { dark: '#b3a897', light: '#5c564c' },
      line: { dark: 'rgba(255, 226, 180, .17)', light: 'rgba(40, 30, 10, .2)' }
    },
    light: '#ffd08e',
    lightDeep: '#5f4321',
    accent: { dark: '#ffcf55', light: '#856000' }
  },
  {
    path: { de: 'journalismus', en: 'journalism' },
    name: { de: 'Journalismus', en: 'Journalism' },
    description: {
      de: 'Von 2009 bis 2015 schrieb Mirko Schubert für neun Auftraggeber über IT und Unterhaltungselektronik, darunter netzwelt.de und teltarif.de.',
      en: 'From 2009 to 2015 Mirko Schubert wrote about IT and consumer electronics for nine clients, among them netzwelt.de and teltarif.de.'
    },
    palette: {
      bg: { dark: '#070708', light: '#f1f1f1' },
      fg: { dark: '#eef1f5', light: '#131416' },
      muted: { dark: '#a4a8ae', light: '#54575c' }
    },
    light: '#f2f6ff',
    lightDeep: '#59606c',
    accent: { dark: '#cfe0f4', light: '#50667d' },
    intro: {
      de: 'Von 2009 bis 2015 habe ich für neun Auftraggeber über IT und Unterhaltungselektronik geschrieben, bei netzwelt.de zuletzt in der Nachtredaktion.',
      en: 'From 2009 to 2015 I wrote about IT and consumer electronics for nine clients, ending up on the night desk at netzwelt.de.'
    }
  }
]

/** A room by its English address, for pages with a folder of their own */
export function roomOf(path: string): Room {
  const room = rooms.find((entry) => entry.path.en === path)
  if (!room) throw new Error(`There is no room called ${path}`)
  return room
}

import { type Palette, rooms, type SitePage } from './rooms.ts'
import type { Locale } from './locales.ts'

export const contact = {
  email: 'office@mirkoschubert.de',
  github: 'https://github.com/mirkoschubert',
  phone: '+49 174 6057248',
  address: [
    'Mirko Schubert',
    'c/o Autorenglück #96619',
    'Albert-Einstein-Str. 47',
    '02977 Hoyerswerda'
  ],
  pgp: '0E47 02A9 E550 6C4D 35CD 3523 1411 0F3D 8B09 7056'
}

const neutral: Palette = { bg: { dark: '#070707', light: '#f1f0ee' } }
const neutralLight = '#f4efe6'

export const home: SitePage = {
  path: { de: '', en: '' },
  name: { de: 'Mirko Schubert', en: 'Mirko Schubert' },
  description: {
    de: 'Mirko Schubert aus Hamburg entwickelt Software, macht Musik, fotografiert und schreibt. Projekte, Alben, Fotos, Texte und Artikel an einem Ort.',
    en: 'Mirko Schubert from Hamburg builds software, makes music, takes photos and writes. Projects, albums, photos, texts and articles in one place.'
  },
  palette: { bg: { dark: '#040405', light: '#e6e4e1' } },
  light: neutralLight
}

export const about: SitePage = {
  path: { de: 'ueber-mich', en: 'about' },
  name: { de: 'Über mich', en: 'About me' },
  description: {
    de: 'Musiker seit dem 6. Lebensjahr, Entwickler seit 1995, Diplom-Musikpädagoge und IT-Journalist: wer Mirko Schubert ist und was wann entstanden ist.',
    en: 'Musician since the age of 6, developer since 1995, music educator and IT journalist: who Mirko Schubert is and what was made when.'
  },
  palette: neutral,
  light: neutralLight
}

export const legalNotice: SitePage = {
  path: { de: 'impressum', en: 'legal-notice' },
  name: { de: 'Impressum', en: 'Legal notice' },
  description: {
    de: 'Impressum der Website von Mirko Schubert: Anschrift, Kontakt und Angaben gemäß §5 DDG.',
    en: 'Legal notice for the website of Mirko Schubert: address, contact and information under §5 DDG.'
  },
  palette: neutral,
  light: neutralLight
}

export const privacy: SitePage = {
  path: { de: 'datenschutz', en: 'privacy' },
  name: { de: 'Datenschutz', en: 'Privacy' },
  description: {
    de: 'Welche Daten die Website von Mirko Schubert verarbeitet: Hosting, Inhalte, Statistik ohne Cookies. Und welche Rechte du hast.',
    en: 'Which data the website of Mirko Schubert processes: hosting, content, statistics without cookies. And which rights you have.'
  },
  palette: neutral,
  light: neutralLight
}

/** Every page with an address of its own, apart from the start page */
export const subpages: SitePage[] = [...rooms, about, legalNotice, privacy]

/** Where the door at the end of a page leads: through all rooms, then to "About me", and from there to the start */
export function pageAfter(page: SitePage) {
  const round = [...rooms, about]
  return round[(round.indexOf(page) + 1) % round.length]
}

export const hrefOf = (page: SitePage, locale: Locale) =>
  `/${page.path[locale]}`

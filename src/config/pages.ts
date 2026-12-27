import { type Palette, rooms, type SitePage } from './rooms.ts'
import type { Locale } from './locales.ts'

export const contact = {
  email: 'office@mirkoschubert.de',
  github: 'https://github.com/mirkoschubert'
}

const neutral: Palette = { bg: { dark: '#070707', light: '#f1f0ee' } }
const neutralLight = '#f4efe6'

export const home: SitePage = {
  path: { de: '', en: '' },
  name: { de: 'Mirko Schubert', en: 'Mirko Schubert' },
  palette: { bg: { dark: '#040405', light: '#e6e4e1' } },
  light: neutralLight
}

export const about: SitePage = {
  path: { de: 'ueber-mich', en: 'about' },
  name: { de: 'Über mich', en: 'About me' },
  palette: neutral,
  light: neutralLight
}

export const legalNotice: SitePage = {
  path: { de: 'impressum', en: 'legal-notice' },
  name: { de: 'Impressum', en: 'Legal notice' },
  palette: neutral,
  light: neutralLight
}

export const privacy: SitePage = {
  path: { de: 'datenschutz', en: 'privacy' },
  name: { de: 'Datenschutz', en: 'Privacy' },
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

import type { Locale } from '@/config/locales'

const de = {
  claim:
    'Ich entwickle Software, mache Musik, fotografiere und schreibe. Jede Tür führt in einen eigenen Raum.',
  areas: 'Bereiche',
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
  textPending: 'Der Text folgt.'
}

type Texts = typeof de

const en: Texts = {
  claim:
    'I build software, make music, take photos and write. Every door leads to a room of its own.',
  areas: 'Areas',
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
  textPending: 'The text will follow.'
}

export const texts: Record<Locale, Texts> = { de, en }

export const locales = ['de', 'en'] as const

export type Locale = (typeof locales)[number]
export type Localized<T = string> = Record<Locale, T>

export const origins: Localized = {
  de: 'https://mirkoschubert.de',
  en: 'https://mirkoschubert.com'
}

export const otherLocale = (locale: Locale): Locale =>
  locale === 'de' ? 'en' : 'de'

const matchesDomain = (hostname: string, domain: string) =>
  hostname === domain || hostname.endsWith(`.${domain}`)

/** Returns null where the host says nothing about the language: Vercel previews and plain localhost. */
export function localeFromHost(host: string): Locale | null {
  const hostname = host.replace(/:\d+$/, '').toLowerCase()

  for (const locale of locales) {
    if (hostname === `${locale}.localhost`) return locale
    if (matchesDomain(hostname, new URL(origins[locale]).hostname))
      return locale
  }
  return null
}

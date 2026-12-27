import type { Metadata } from 'next'
import { currentLocale } from './current-locale'
import type { SitePage } from './rooms'
import { home, hrefOf } from './pages'
import { origins } from './locales'

export async function pageMetadata(page: SitePage): Promise<Metadata> {
  const locale = await currentLocale()
  const de = origins.de + hrefOf(page, 'de')
  const en = origins.en + hrefOf(page, 'en')

  return {
    title: page === home ? { absolute: home.name[locale] } : page.name[locale],
    alternates: {
      canonical: locale === 'de' ? de : en,
      languages: { de, en, 'x-default': en }
    }
  }
}

import type { Metadata } from 'next'
import { currentLocale } from './current-locale'
import { iconOf } from './icon'
import type { SitePage } from './rooms'
import { home, hrefOf } from './pages'
import { origins } from './locales'

export async function pageMetadata(page: SitePage): Promise<Metadata> {
  const locale = await currentLocale()
  const de = origins.de + hrefOf(page, 'de')
  const en = origins.en + hrefOf(page, 'en')

  return {
    title: page === home ? { absolute: home.name[locale] } : page.name[locale],
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '32x32' },
        { url: iconOf(page), type: 'image/svg+xml' }
      ],
      apple: '/apple-touch-icon.png'
    },
    alternates: {
      canonical: locale === 'de' ? de : en,
      languages: { de, en, 'x-default': en }
    }
  }
}

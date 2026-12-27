import type { Metadata } from 'next'
import { currentLocale } from './current-locale'
import { iconOf } from './icon'
import type { SitePage } from './rooms'
import { home, hrefOf } from './pages'
import { origins, otherLocale } from './locales'

const homeTitle = {
  de: 'Mirko Schubert - Software, Musik, Fotografie, Texte',
  en: 'Mirko Schubert - Software, music, photography, writing'
}
const territories = { de: 'de_DE', en: 'en_US' }

export async function pageMetadata(page: SitePage): Promise<Metadata> {
  const locale = await currentLocale()
  const de = origins.de + hrefOf(page, 'de')
  const en = origins.en + hrefOf(page, 'en')
  const url = locale === 'de' ? de : en
  const description = page.description[locale]

  return {
    title: page === home ? { absolute: homeTitle[locale] } : page.name[locale],
    description,
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '32x32' },
        { url: iconOf(page), type: 'image/svg+xml' }
      ],
      apple: '/apple-touch-icon.png'
    },
    alternates: {
      canonical: url,
      languages: { de, en, 'x-default': en }
    },
    openGraph: {
      type: 'website',
      siteName: 'Mirko Schubert',
      title: page.name[locale],
      description,
      url,
      locale: territories[locale],
      alternateLocale: territories[otherLocale(locale)],
      images: [
        {
          url: `/previews/${page.path.en || 'start'}-${locale}.jpg`,
          width: 1200,
          height: 630,
          alt: `${page.name[locale]} - Mirko Schubert`
        }
      ]
    },
    twitter: { card: 'summary_large_image' }
  }
}

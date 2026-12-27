import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { PlainTitle } from '@/components/frame/PlainTitle'
import { localeFromHost } from '@/config/locales'
import { texts } from '@/texts'
import { applyLight } from './apply-light'
import { robotoFlex } from './fonts'
import './globals.css'

// Replaces the whole document, so the frame with its root params is not available here.
// Unlike notFound() this arrives as complete HTML from the server.

const requestLocale = async () =>
  localeFromHost((await headers()).get('host') ?? '') ?? 'de'

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${texts[await requestLocale()].notFound} - Mirko Schubert` }
}

export default async function GlobalNotFound() {
  const locale = await requestLocale()
  const t = texts[locale]

  return (
    <html
      lang={locale}
      data-light="off"
      className={robotoFlex.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyLight }} />
      </head>
      <body>
        <main>
          <PlainTitle title={t.notFound} intro={t.notFoundText}>
            {/* Leaves this document, which has a different root than the pages */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">{t.toStart}</a>
          </PlainTitle>
        </main>
      </body>
    </html>
  )
}

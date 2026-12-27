import type { Metadata } from 'next'
import Script from 'next/script'
import type { ReactNode } from 'react'
import { NEW_TAB_HINT } from '@/components/text/ExternalLink'
import { analytics } from '@/config/analytics'
import { currentLocale } from '@/config/current-locale'
import { locales, origins } from '@/config/locales'
import { texts } from '@/texts'
import { applyLight } from '../apply-light'
import { literata, robotoFlex, robotoMono } from '../fonts'
import '../globals.css'

export const dynamicParams = false
export const generateStaticParams = () => locales.map((locale) => ({ locale }))

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale()
  return {
    metadataBase: new URL(origins[locale]),
    manifest: '/manifest.webmanifest',
    title: { template: '%s - Mirko Schubert', default: 'Mirko Schubert' }
  }
}

export default async function RootLayout({
  children
}: {
  children: ReactNode
}) {
  const locale = await currentLocale()

  return (
    <html
      lang={locale}
      data-light="off"
      className={`${robotoFlex.variable} ${literata.variable} ${robotoMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: applyLight }} />
      </head>
      <body>
        {children}
        <span id={NEW_TAB_HINT} hidden>
          {texts[locale].newTab}
        </span>
        {analytics && (
          <Script
            src={analytics.src}
            data-website-id={analytics.websiteId}
            data-domains={analytics.domains}
            data-do-not-track="true"
            data-exclude-search="true"
          />
        )}
      </body>
    </html>
  )
}

import type { MetadataRoute } from 'next'
import { home, hrefOf } from '@/config/pages'
import { type Locale, locales } from '@/config/locales'
import { rooms } from '@/config/rooms'

export const dynamic = 'force-static'
export const generateStaticParams = () => locales.map((locale) => ({ locale }))

/** Makes the website installable. The proxy maps /manifest.webmanifest here. */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/[locale]/manifest'>
) {
  const locale = (await params).locale as Locale
  const background = home.palette.bg.dark

  const manifest: MetadataRoute.Manifest = {
    // Same as the former website, so installed copies of it turn into this one
    id: '/',
    start_url: '/',
    scope: '/',
    lang: locale,
    name: home.name[locale],
    short_name: home.name[locale],
    description: home.description[locale],
    display: 'standalone',
    background_color: background,
    theme_color: background,
    icons: [
      { src: '/app-icons/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/app-icons/512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/app-icons/maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ],
    // No platform promises to show more than four
    shortcuts: rooms.slice(0, 4).map((room) => ({
      name: room.name[locale],
      url: hrefOf(room, locale),
      icons: [
        {
          src: `/app-icons/${room.path.en}.png`,
          sizes: '96x96',
          type: 'image/png'
        }
      ]
    })),
    screenshots: [
      {
        src: `/previews/start-${locale}.jpg`,
        sizes: '1200x630',
        type: 'image/jpeg',
        form_factor: 'wide'
      },
      {
        src: `/previews/phone-${locale}.jpg`,
        sizes: '780x1688',
        type: 'image/jpeg',
        form_factor: 'narrow'
      }
    ]
  }

  return Response.json(manifest, {
    headers: { 'Content-Type': 'application/manifest+json' }
  })
}

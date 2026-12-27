import { home, hrefOf, subpages } from '@/config/pages'
import { type Locale, locales, origins } from '@/config/locales'

export const dynamic = 'force-static'
export const generateStaticParams = () => locales.map((locale) => ({ locale }))

/** One sitemap per domain. The proxy maps /sitemap.xml here. */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/[locale]/sitemap'>
) {
  const locale = (await params).locale as Locale
  const urls = [home, ...subpages].map(
    (page) => `<url><loc>${origins[locale]}${hrefOf(page, locale)}</loc></url>`
  )

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } }
  )
}

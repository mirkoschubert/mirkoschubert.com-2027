import { type Locale, locales, origins } from '@/config/locales'

export const dynamic = 'force-static'
export const generateStaticParams = () => locales.map((locale) => ({ locale }))

export async function GET(
  _request: Request,
  { params }: RouteContext<'/[locale]/robots.txt'>
) {
  const locale = (await params).locale as Locale
  return new Response(
    `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origins[locale]}/sitemap.xml\n`
  )
}

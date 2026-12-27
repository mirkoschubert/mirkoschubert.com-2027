import { type NextRequest, NextResponse } from 'next/server'
import { resolvePath } from '@/config/routing'
import { type Locale, localeFromHost } from '@/config/locales'

const PREVIEW_COOKIE = 'preview-locale'

const isLocale = (value: string | null | undefined): value is Locale =>
  value === 'de' || value === 'en'

export function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const domainLocale = localeFromHost(host)
  // nextUrl reports the server's own host in some environments, so take the requested one
  const origin = `${request.nextUrl.protocol}//${host}`

  if (domainLocale) return route(request, domainLocale, origin)

  // Previews only: a session cookie stands in for the missing second domain
  const requested = request.nextUrl.searchParams.get('lang')
  if (isLocale(requested)) {
    // Set one by one: parsed as a whole, a path like //example.com would be a host
    const url = new URL(origin)
    url.pathname = request.nextUrl.pathname
    url.search = request.nextUrl.search
    url.searchParams.delete('lang')
    const response = NextResponse.redirect(url, 307)
    response.cookies.set(PREVIEW_COOKIE, requested, {
      httpOnly: true,
      sameSite: 'lax'
    })
    return response
  }

  const remembered = request.cookies.get(PREVIEW_COOKIE)?.value
  const response = route(
    request,
    isLocale(remembered) ? remembered : 'de',
    origin
  )
  response.headers.set('X-Robots-Tag', 'noindex')
  return response
}

function route(request: NextRequest, locale: Locale, origin: string) {
  const { type, pathname } = resolvePath(locale, request.nextUrl.pathname)

  if (type === 'redirect')
    return NextResponse.redirect(
      new URL(pathname + request.nextUrl.search, origin),
      308
    )

  const url = request.nextUrl.clone()
  url.pathname = pathname
  return NextResponse.rewrite(url)
}

export const config = {
  // The Studio answers on every host and has no language
  matcher: [
    '/((?!api/|studio(?:/|$)|_next/|_vercel/|.*\\.).*)',
    '/sitemap.xml',
    '/manifest.webmanifest',
    '/robots.txt'
  ]
}

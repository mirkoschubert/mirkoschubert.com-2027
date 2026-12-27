import { subpages } from './pages.ts'
import { type Locale, localeFromHost, origins } from './locales.ts'

export interface Route {
  type: 'rewrite' | 'redirect'
  pathname: string
}

/**
 * Maps a public address to its folder below app/[locale]. An address in the
 * other language redirects. Anything unknown, including /de/... and /en/...,
 * ends up below the locale and is answered there with a 404.
 */
export function resolvePath(locale: Locale, pathname: string): Route {
  // Folders with these names would trigger the metadata conventions of Next.js
  if (pathname === '/sitemap.xml')
    return { type: 'rewrite', pathname: `/${locale}/sitemap` }
  if (pathname === '/manifest.webmanifest')
    return { type: 'rewrite', pathname: `/${locale}/manifest` }

  const [first, ...rest] = pathname.split('/').filter(Boolean)
  const page = subpages.find(
    ({ path }) => first === path.de || first === path.en
  )

  if (!page)
    return {
      type: 'rewrite',
      pathname: pathname === '/' ? `/${locale}` : `/${locale}${pathname}`
    }

  if (page.path[locale] !== first) {
    return {
      type: 'redirect',
      pathname: `/${[page.path[locale], ...rest].join('/')}`
    }
  }
  return {
    type: 'rewrite',
    pathname: `/${[locale, page.path.en, ...rest].join('/')}`
  }
}

/** Address of a page in the other language, as seen from the current host. */
export function urlInLocale(
  current: Pick<URL, 'protocol' | 'host' | 'port'>,
  target: Locale,
  href: string,
  light: string
): string {
  const known = localeFromHost(current.host)
  let url: URL

  if (!known) {
    // Previews have a single host, there the proxy remembers the language
    url = new URL(href, `${current.protocol}//${current.host}`)
    url.searchParams.set('lang', target)
  } else if (/\.localhost(:\d+)?$/.test(current.host)) {
    url = new URL(
      href,
      `${current.protocol}//${target}.localhost${current.port && `:${current.port}`}`
    )
  } else {
    url = new URL(href, origins[target])
  }

  // localStorage is bound to one domain, so the light travels in the address
  url.searchParams.set('light', light)
  return url.href
}

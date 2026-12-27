import { type Locale, origins } from './locales'
import { about, contact, home, hrefOf } from './pages'
import type { SitePage } from './rooms'

/** An entry of schema.org */
export type Thing = Record<string, unknown> & { '@type': string }

// One person, whichever language a page is in
export const me = { '@id': `${origins.en}/#person` }

const person = (locale: Locale): Thing => ({
  '@type': 'Person',
  ...me,
  name: 'Mirko Schubert',
  url: origins[locale] + hrefOf(about, locale),
  image: `${origins[locale]}/portrait.webp`,
  description: about.description[locale],
  jobTitle:
    locale === 'de'
      ? ['Softwareentwickler', 'Musiker', 'Journalist']
      : ['Software developer', 'Musician', 'Journalist'],
  homeLocation: { '@type': 'City', name: 'Hamburg' },
  email: contact.email,
  sameAs: [contact.github],
  affiliation: {
    '@type': 'Organization',
    name: 'MUSIKUSS RECORDS',
    url: 'https://musikuss-records.com'
  }
})

/**
 * What a page is about, for search engines and assistants. "content" are the things
 * it shows, they also stand on the page as text.
 */
export function describePage(
  page: SitePage,
  locale: Locale,
  content: Thing[] = []
) {
  const site = { '@id': `${origins[locale]}/#website` }
  const start = `${origins[locale]}/`
  const url = origins[locale] + hrefOf(page, locale)
  const graph: Thing[] = [
    person(locale),
    {
      '@type': 'WebSite',
      ...site,
      url: start,
      name: 'Mirko Schubert',
      inLanguage: locale,
      publisher: me
    },
    {
      '@type':
        page === about
          ? 'ProfilePage'
          : content.length
            ? 'CollectionPage'
            : 'WebPage',
      '@id': `${url}#page`,
      url,
      name: page.name[locale],
      description: page.description[locale],
      inLanguage: locale,
      isPartOf: site,
      ...((page === about || page === home) && { mainEntity: me }),
      ...(content.length && {
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: content.length,
          itemListElement: content.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item
          }))
        }
      })
    }
  ]
  if (page !== home) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [home, page].map((entry, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: entry.name[locale],
        item: origins[locale] + hrefOf(entry, locale)
      }))
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

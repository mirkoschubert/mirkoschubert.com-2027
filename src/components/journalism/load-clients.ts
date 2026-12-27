import { currentLocale } from '@/config/current-locale'
import { sanityFetch } from '@/sanity/fetch'
import { localize } from '@/sanity/localize'
import { PUBLICATIONS_QUERY } from '@/sanity/queries'

/** Everybody Mirko wrote for, in the order he started */
export async function loadClients() {
  const locale = await currentLocale()
  const dates = new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC'
  })
  const publications = await sanityFetch(PUBLICATIONS_QUERY, [
    'publication',
    'pressLink'
  ])

  return publications.map(({ _id, name, description, period, articles }) => {
    const from = period?.from ?? period?.to ?? undefined
    return {
      id: _id,
      name: name ?? '',
      description: localize(description, locale),
      period: from ? { from, to: period?.to ?? from } : undefined,
      articles: articles.flatMap(({ _id, title, url, date }) =>
        title && url
          ? {
              id: _id,
              title,
              url,
              date: date ? dates.format(new Date(date)) : ''
            }
          : []
      )
    }
  })
}

export type Client = Awaited<ReturnType<typeof loadClients>>[number]

/** Headlines of each client for the tickers, those with the most first */
export function headlinesOf(clients: Client[]) {
  return clients
    .map(({ articles }) => articles.map(({ title }) => title))
    .filter((titles) => titles.length)
    .sort((a, b) => b.length - a.length)
}

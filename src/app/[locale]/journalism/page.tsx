import { Footer } from '@/components/frame/Footer'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { ClientList } from '@/components/journalism/ClientList'
import clientStyles from '@/components/journalism/ClientList.module.css'
import {
  describeArticles,
  headlinesOf,
  loadClients
} from '@/components/journalism/load-clients'
import { Ticker } from '@/components/journalism/Ticker'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { roomOf } from '@/config/rooms'
import { texts } from '@/texts'

const room = roomOf('journalism')

export const generateMetadata = () => pageMetadata(room)

export default async function JournalismPage() {
  const locale = await currentLocale()
  const t = texts[locale]
  const clients = await loadClients()

  const ends = clients.flatMap(({ period }) =>
    period ? [period.from, period.to] : []
  )
  const first = Math.min(...ends)
  const years = ends.length
    ? Array.from({ length: Math.max(...ends) - first + 1 }, (_, i) => first + i)
    : []

  return (
    <Frame page={room} content={describeArticles(clients)}>
      <Header page={room} />
      <main id="content" tabIndex={-1}>
        <noscript>
          <style>{`.${clientStyles.reveal}{grid-template-rows:1fr!important;visibility:visible!important}`}</style>
        </noscript>
        <Ticker
          title={room.name[locale]}
          headlines={headlinesOf(clients)}
          texts={t.ticker}
        >
          <h1>{room.name[locale]}</h1>
          <p>{room.intro?.[locale]}</p>
        </Ticker>
        <ClientList
          texts={{
            heading: t.clients.heading(clients.length),
            hint: t.clients.hint,
            none: t.clients.none
          }}
          years={years}
          clients={clients.map(({ period, articles, ...client }) => ({
            ...client,
            articles,
            period: period && {
              start: period.from - first + 1,
              end: period.to - first + 1,
              label: t.clients.period(period.from, period.to)
            },
            count: articles.length
              ? t.clients.articles(articles.length)
              : undefined
          }))}
        />
      </main>
      <Footer page={room} />
    </Frame>
  )
}

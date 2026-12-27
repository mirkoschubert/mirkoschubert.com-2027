import type { ReactNode } from 'react'
import { Footer } from '@/components/frame/Footer'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { currentLocale } from '@/config/current-locale'
import type { SitePage } from '@/config/rooms'
import styles from './LegalPage.module.css'
import { Window } from './Window'

export async function LegalPage({
  page,
  intro,
  blinds,
  children
}: {
  page: SitePage
  intro: string
  blinds?: boolean
  children: ReactNode
}) {
  const locale = await currentLocale()

  return (
    <Frame page={page}>
      <Header page={page} />
      <main id="content" tabIndex={-1}>
        <Window blinds={blinds}>
          <h1>{page.name[locale]}</h1>
          <p>{intro}</p>
        </Window>
        <div className={styles.sections}>{children}</div>
      </main>
      <Footer page={page} door={false} />
    </Frame>
  )
}

/** Heading on the left, text next to it */
export function Section({
  title,
  children
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  )
}

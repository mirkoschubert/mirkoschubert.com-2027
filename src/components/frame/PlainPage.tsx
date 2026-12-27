import type { ReactNode } from 'react'
import { currentLocale } from '@/config/current-locale'
import type { SitePage } from '@/config/rooms'
import { Footer } from './Footer'
import { Frame } from './Frame'
import { Header } from './Header'
import styles from './PlainPage.module.css'
import { PlainTitle } from './PlainTitle'

/** Frame with a plain title. Stands in for every page that has no design of its own yet. */
export async function PlainPage({
  page,
  intro,
  door,
  children
}: {
  page: SitePage
  intro?: string
  door?: boolean
  children?: ReactNode
}) {
  const locale = await currentLocale()

  return (
    <Frame page={page}>
      <Header page={page} />
      <main id="content" tabIndex={-1} className={styles.main}>
        <PlainTitle title={page.name[locale]} intro={intro} />
        {children}
      </main>
      <Footer page={page} door={door} />
    </Frame>
  )
}

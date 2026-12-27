import Link from 'next/link'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { Doors } from '@/components/start/Doors'
import styles from '@/components/start/Start.module.css'
import { ExternalLink } from '@/components/text/ExternalLink'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import {
  about,
  contact,
  home,
  hrefOf,
  legalNotice,
  privacy
} from '@/config/pages'
import { texts } from '@/texts'

export const generateMetadata = () => pageMetadata(home)

export default async function StartPage() {
  const locale = await currentLocale()

  return (
    <Frame page={home} className={styles.start}>
      <Header page={home}>
        <h1 className={styles.name}>Mirko Schubert</h1>
        <p className={styles.claim}>{texts[locale].claim}</p>
        <Link className={styles.about} href={hrefOf(about, locale)}>
          {about.name[locale]}
        </Link>
      </Header>
      <main id="content" tabIndex={-1} className={styles.main}>
        <Doors />
      </main>
      <footer className={styles.footer}>
        <Link className={styles.phone} href={hrefOf(about, locale)}>
          {about.name[locale]}
        </Link>
        <ExternalLink className={styles.phone} href={contact.github}>
          GitHub
        </ExternalLink>
        <Link href={hrefOf(legalNotice, locale)}>
          {legalNotice.name[locale]}
        </Link>
        <Link href={hrefOf(privacy, locale)}>{privacy.name[locale]}</Link>
        <a className={styles.phone} href={`mailto:${contact.email}`}>
          {contact.email}
        </a>
      </footer>
    </Frame>
  )
}

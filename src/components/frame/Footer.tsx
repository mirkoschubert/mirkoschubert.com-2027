import Link from 'next/link'
import type { CSSProperties } from 'react'
import { ExternalLink } from '@/components/text/ExternalLink'
import { currentLocale } from '@/config/current-locale'
import {
  about,
  contact,
  hrefOf,
  legalNotice,
  pageAfter,
  privacy
} from '@/config/pages'
import type { SitePage } from '@/config/rooms'
import { texts } from '@/texts'
import styles from './Footer.module.css'

export async function Footer({
  page,
  door = true
}: {
  page: SitePage
  door?: boolean
}) {
  const locale = await currentLocale()
  const t = texts[locale]
  const next = door ? pageAfter(page) : undefined

  return (
    <footer className={styles.footer}>
      {next && (
        <Link
          className={styles.door}
          href={hrefOf(next, locale)}
          style={{ '--glow-color': next.light } as CSSProperties}
        >
          <span className={styles.gap} aria-hidden="true" />
          <span className={styles.label}>{t.nextDoor}</span>{' '}
          <span className={styles.room}>{next.name[locale]}</span>
        </Link>
      )}
      <div className={styles.end}>
        <div>
          <p>{t.commissions}</p>
          <a className={styles.mail} href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </div>
        <ul className={styles.links}>
          <li>
            <ExternalLink href={contact.github}>GitHub</ExternalLink>
          </li>
          {[about, legalNotice, privacy].map((entry) => (
            <li key={entry.path.en}>
              <Link href={hrefOf(entry, locale)}>{entry.name[locale]}</Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}

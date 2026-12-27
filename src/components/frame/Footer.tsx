import Link from 'next/link'
import type { CSSProperties } from 'react'
import { currentLocale } from '@/config/current-locale'
import { rooms, type SitePage } from '@/config/rooms'
import { about, contact, hrefOf, legalNotice, privacy } from '@/config/pages'
import { texts } from '@/texts'
import styles from './Footer.module.css'

/** The room after this one. Behind the last room, and outside of the rooms, it starts over. */
const roomAfter = (page: SitePage) =>
  rooms[(rooms.findIndex((room) => room === page) + 1) % rooms.length]

export async function Footer({
  page,
  door = true
}: {
  page: SitePage
  door?: boolean
}) {
  const locale = await currentLocale()
  const t = texts[locale]
  const next = door ? roomAfter(page) : undefined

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
            <a href={contact.github}>GitHub</a>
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

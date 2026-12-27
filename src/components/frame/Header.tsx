import Link from 'next/link'
import type { ReactNode } from 'react'
import { currentLocale } from '@/config/current-locale'
import { rooms, type SitePage } from '@/config/rooms'
import { about, home, hrefOf } from '@/config/pages'
import { otherLocale } from '@/config/locales'
import { texts } from '@/texts'
import styles from './Header.module.css'
import { LanguageSwitch } from './LanguageSwitch'
import { LightSwitch } from './LightSwitch'
import { Navigation } from './Navigation'

/** Name, navigation and switches, in the same spot on every page. */
export async function Header({
  page,
  children
}: {
  page: SitePage
  children?: ReactNode
}) {
  const locale = await currentLocale()
  const t = texts[locale]
  const target = otherLocale(locale)

  return (
    <header className={styles.header}>
      {children ?? (
        <>
          <Link className={styles.name} href={hrefOf(home, locale)}>
            Mirko Schubert
          </Link>
          <Navigation label={t.areas}>
            {[...rooms, about].map((entry) => (
              <li key={entry.path.en}>
                <Link
                  href={hrefOf(entry, locale)}
                  aria-current={entry === page ? 'page' : undefined}
                >
                  {entry.name[locale]}
                </Link>
              </li>
            ))}
          </Navigation>
        </>
      )}
      <LanguageSwitch
        current={locale}
        target={target}
        href={hrefOf(page, target)}
        label={t.switchLanguage}
        hint={t.switchLanguageHint}
      />
      <LightSwitch on={t.lightOn} off={t.lightOff} />
    </header>
  )
}

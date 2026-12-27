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
import { Menu } from './Menu'
import menuStyles from './Menu.module.css'

/**
 * Name, navigation and switches, in the same spot on every page. On phones a menu
 * holds all but the name. The start page brings its own content and needs no menu,
 * its doors are the navigation.
 */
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

  const switches = (
    <>
      <LanguageSwitch
        current={locale}
        target={target}
        href={hrefOf(page, target)}
        label={t.switchLanguage}
        hint={t.switchLanguageHint}
      />
      <LightSwitch on={t.lightOn} off={t.lightOff} />
    </>
  )

  if (children) {
    return (
      <header className={styles.header}>
        {children}
        {switches}
      </header>
    )
  }

  const links = (
    <ul>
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
    </ul>
  )

  return (
    <header className={styles.header}>
      <Link className={styles.name} href={hrefOf(home, locale)}>
        Mirko Schubert
      </Link>
      <nav className={styles.nav} aria-label={t.areas}>
        {links}
      </nav>
      <div className={styles.switches}>{switches}</div>
      <Menu open={t.menu} close={t.closeMenu}>
        <nav aria-label={t.areas}>{links}</nav>
        <div className={menuStyles.switches}>{switches}</div>
      </Menu>
    </header>
  )
}

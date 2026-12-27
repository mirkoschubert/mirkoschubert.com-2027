'use client'

import type { MouseEvent } from 'react'
import { urlInLocale } from '@/config/routing'
import { type Locale, locales, origins } from '@/config/locales'
import styles from './Switches.module.css'

interface Props {
  current: Locale
  target: Locale
  href: string
  label: string
  hint: string
}

export function LanguageSwitch({ current, target, href, label, hint }: Props) {
  // The static address is the live one. On click it is replaced by one that
  // fits the current environment and carries the light along.
  const complete = (event: MouseEvent<HTMLAnchorElement>) => {
    const light = document.documentElement.dataset.light ?? 'off'
    event.currentTarget.href = urlInLocale(
      new URL(location.href),
      target,
      href,
      light
    )
  }

  return (
    <a
      className={styles.language}
      href={origins[target] + href}
      hrefLang={target}
      title={hint}
      onClick={complete}
    >
      {locales.map((locale) => (
        <span
          key={locale}
          className={locale === current ? styles.active : undefined}
          aria-hidden="true"
        >
          {locale.toUpperCase()}
        </span>
      ))}
      <span className="visually-hidden" lang={target}>
        {label}
      </span>
    </a>
  )
}

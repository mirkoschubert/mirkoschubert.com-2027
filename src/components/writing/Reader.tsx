'use client'

import {
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useSyncExternalStore
} from 'react'
import type { Locale } from '@/config/locales'
import styles from './Reader.module.css'

export interface ReaderEntry {
  /** Anchor of the text */
  id: string
  title: string
  lang?: Locale
  year: string
  /** Kind and year */
  details: string
  body: ReactNode
  next: { id: string; label: string }
}

interface Props {
  label: string
  groups: { heading: string; entries: ReaderEntry[] }[]
}

const PHONE = '(max-width: 860px)'

function watchHash(report: () => void) {
  addEventListener('hashchange', report)
  return () => removeEventListener('hashchange', report)
}
const readHash = () => {
  try {
    return decodeURIComponent(location.hash.slice(1))
  } catch {
    // Not every address somebody types is a valid one
    return ''
  }
}

/**
 * Index on one side, one text on the other. All texts are in the document, the
 * address says which one is shown. That way each of them can be linked to.
 */
export function Reader({ label, groups }: Props) {
  const section = useRef<HTMLElement>(null)
  const entries = groups.flatMap((group) => group.entries)
  const hash = useSyncExternalStore(watchHash, readHash, () => '')
  const chosen = entries.find(({ id }) => id === hash)
  const shown = chosen ?? entries[0]
  const chosenId = chosen?.id

  // The browser cannot jump to a text that was still hidden when it was chosen
  useEffect(() => {
    if (!chosenId) return
    const article = document.getElementById(chosenId)
    article?.focus({ preventScroll: true })
    // Beside the index the page stays where it is, as long as the title is in sight
    const top = article?.getBoundingClientRect().top ?? -1
    const inSight = top >= 0 && top < innerHeight / 2
    if (matchMedia(PHONE).matches || !inSight) section.current?.scrollIntoView()
  }, [chosenId])

  /** Choosing the shown text once more still leads to its beginning */
  const readAgain = (event: MouseEvent, id: string) => {
    if (id !== chosenId) return
    event.preventDefault()
    section.current?.scrollIntoView()
  }

  return (
    <section ref={section} className={styles.reader} aria-label={label}>
      <nav className={styles.index} aria-label={label}>
        {groups.map(({ heading, entries }) => (
          <div key={heading}>
            <h2>{heading}</h2>
            <ul>
              {entries.map(({ id, title, lang, year }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={id === shown?.id ? 'true' : undefined}
                    onClick={(event) => readAgain(event, id)}
                  >
                    <span lang={lang}>{title}</span>
                    <span>{year}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className={styles.texts}>
        {entries.map(({ id, title, lang, details, body, next }) => (
          <article
            key={id}
            id={id}
            tabIndex={-1}
            lang={lang}
            className={id === shown?.id ? '' : styles.hidden}
          >
            <h2>{title}</h2>
            <p className={styles.details}>{details}</p>
            {body}
            <a className={styles.next} href={`#${next.id}`} data-scripted>
              {next.label}
            </a>
          </article>
        ))}
      </div>
    </section>
  )
}

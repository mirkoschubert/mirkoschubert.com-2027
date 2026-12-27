'use client'

import { type CSSProperties, useState } from 'react'
import { ExternalLink } from '@/components/text/ExternalLink'
import type { LocalizedValue } from '@/sanity/localize'
import styles from './ClientList.module.css'

export interface ClientItem {
  id: string
  name: string
  description?: LocalizedValue<string>
  /** Columns on the scale, counted from 1, and the same in words */
  period?: { start: number; end: number; label: string }
  /** How many articles, in words */
  count?: string
  articles: { id: string; title: string; url: string; date: string }[]
}

interface Props {
  texts: { heading: string; hint: string; none: string }
  years: number[]
  clients: ClientItem[]
}

/** All clients on a time scale. At most one is open, the first one to begin with. */
export function ClientList({ texts, years, clients }: Props) {
  const [open, setOpen] = useState(clients[0]?.id)

  return (
    <section
      className={styles.section}
      style={{ '--years': years.length } as CSSProperties}
      aria-labelledby="clients"
    >
      <div className={styles.head}>
        <h2 id="clients">{texts.heading}</h2>
        <p>{texts.hint}</p>
      </div>
      <div className={styles.scale} aria-hidden="true">
        {years.map((year) => (
          <span key={year}>{year}</span>
        ))}
      </div>
      <ul>
        {clients.map((client) => (
          <ClientRow
            key={client.id}
            client={client}
            none={texts.none}
            open={open === client.id}
            onToggle={() => setOpen(open === client.id ? undefined : client.id)}
          />
        ))}
      </ul>
    </section>
  )
}

function ClientRow({
  client,
  none,
  open,
  onToggle
}: {
  client: ClientItem
  none: string
  open: boolean
  onToggle: () => void
}) {
  const { id, name, description, period, count, articles } = client

  return (
    <li className={`${styles.row} ${open ? styles.open : ''}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
        >
          <span className={styles.name}>{name}</span>
          {period && (
            <>
              <span className={styles.period}>{period.label}</span>
              <span
                className={styles.lights}
                style={
                  {
                    '--start': period.start,
                    '--end': period.end
                  } as CSSProperties
                }
              />
            </>
          )}
          <span className={styles.count}>{count}</span>
        </button>
      </h3>
      <div id={id} className={styles.reveal}>
        <div>
          <div className={styles.content}>
            <p lang={description?.lang}>{description?.value}</p>
            {articles.length ? (
              <ul>
                {articles.map(({ id, title, url, date }) => (
                  <li key={id}>
                    <ExternalLink href={url} lang="de">
                      {title}
                    </ExternalLink>
                    <span>{date}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{none}</p>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}

'use client'

import Link from 'next/link'
import { type CSSProperties, type PointerEvent, useState } from 'react'
import { nearest } from './moments'
import styles from './Timeline.module.css'

/** Percent of the scale, further away from an entry nothing is shown */
const REACH = 3.4

/** All places are percent of the scale */
export interface TimelineRow {
  id: string
  room: string
  href: string
  color: string
  /** How many entries since when */
  summary: string
  from: number
  to: number
  entries: { id: string; label: string; place: number }[]
}

interface Props {
  rows: TimelineRow[]
  years: { year: number; place: number }[]
}

/** One line for each room, with a mark for everything that was made. */
export function Timeline({ rows, years }: Props) {
  /** The mark next to the pointer */
  const [shown, setShown] = useState<string>()

  const point = (event: PointerEvent, row: TimelineRow) => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const place = ((event.clientX - left) / width) * 100
    setShown(nearest(row.entries, place, REACH)?.id)
  }

  return (
    <div className={styles.timeline}>
      {rows.map((row) => {
        const entry = row.entries.find(({ id }) => id === shown)
        return (
          <div
            key={row.id}
            className={styles.row}
            style={
              {
                '--accent': row.color,
                '--from': `${row.from}%`,
                '--to': `${100 - row.to}%`
              } as CSSProperties
            }
          >
            <div className={styles.room}>
              <h3>
                <Link href={row.href}>{row.room}</Link>
              </h3>
              <p>{row.summary}</p>
            </div>
            <div
              className={styles.line}
              onPointerMove={(event) => point(event, row)}
              onPointerDown={(event) => point(event, row)}
              onPointerLeave={(event) => {
                // A lifted finger leaves too, but then the name is wanted
                if (event.pointerType === 'mouse') setShown(undefined)
              }}
            >
              {years.map(({ year, place }) => (
                <span
                  key={year}
                  className={styles.grid}
                  style={{ left: `${place}%` }}
                />
              ))}
              {row.entries.map(({ id, place }) => (
                <i
                  key={id}
                  className={id === shown ? styles.shown : ''}
                  style={{ left: `${place}%` }}
                />
              ))}
              {entry && (
                <p
                  className={styles.label}
                  // Close to the edges it grows towards the middle
                  data-side={
                    entry.place < 16 ? 'start' : entry.place > 78 ? 'end' : ''
                  }
                  style={{ left: `${entry.place}%` }}
                >
                  {entry.label}
                </p>
              )}
            </div>
          </div>
        )
      })}
      <div className={styles.years} aria-hidden="true">
        <div>
          {years.map(({ year, place }) => (
            <span key={year} style={{ left: `${place}%` }}>
              {year}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

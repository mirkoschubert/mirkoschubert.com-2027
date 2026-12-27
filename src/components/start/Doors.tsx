import Link from 'next/link'
import type { CSSProperties } from 'react'
import { currentLocale } from '@/config/current-locale'
import { rooms } from '@/config/rooms'
import { hrefOf } from '@/config/pages'
import { texts } from '@/texts'
import styles from './Start.module.css'

/** One door per room. Without the scene, a door is a plain patch of that room's light. */
export async function Doors() {
  const locale = await currentLocale()

  return (
    <nav className={styles.doors} aria-label={texts[locale].areas}>
      <ul style={{ '--count': rooms.length } as CSSProperties}>
        {rooms.map((room, index) => (
          <li key={room.path.en}>
            <Link
              className={styles.door}
              href={hrefOf(room, locale)}
              style={
                {
                  '--index': index,
                  '--light': room.light,
                  '--deep': room.lightDeep
                } as CSSProperties
              }
            >
              <span className={styles.room}>{room.name[locale]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

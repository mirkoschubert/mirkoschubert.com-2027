import Image from 'next/image'
import type { CSSProperties } from 'react'
import { currentLocale } from '@/config/current-locale'
import { texts } from '@/texts'
import { cssColors } from './album-colors'
import type { loadAlbums } from './load-albums'
import { TrackButton } from './TrackButton'
import styles from './Albums.module.css'

/** All albums below each other, each lit in the colours of its cover */
export async function Albums({
  albums
}: {
  albums: Awaited<ReturnType<typeof loadAlbums>>
}) {
  const t = texts[await currentLocale()].albums
  const longest = Math.max(
    ...albums.flatMap(({ tracks }) => tracks.map(({ seconds }) => seconds ?? 0))
  )

  return albums.map(
    ({ id, title, colors, kind, description, cover, links, tracks }) => (
      <section
        key={id}
        className={styles.album}
        aria-labelledby={id}
        style={cssColors(colors) as CSSProperties}
      >
        <div className={styles.cover}>
          {cover && (
            <div>
              <Image
                src={cover}
                alt={t.cover(title)}
                width={1500}
                height={1500}
                sizes="(max-width: 860px) 62vw, 32vw"
              />
            </div>
          )}
        </div>
        <div className={styles.text}>
          <h2 id={id}>{title}</h2>
          <p className={styles.description}>
            {kind}.{' '}
            {description && (
              <span lang={description.lang}>{description.value}</span>
            )}
          </p>
          {links.length > 0 && (
            <p className={styles.links}>
              {links.map(({ label, href }) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
            </p>
          )}
          <ul>
            {tracks.map((track) => (
              <li key={track.id}>
                <TrackButton track={track} longest={longest} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    )
  )
}

'use client'

import Link from 'next/link'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import type { HallSources, HallView } from '@/scenes/hall-view'
import styles from './Start.module.css'

interface DoorItem {
  /** English address of the room, picks the scene behind the door */
  room: string
  href: string
  name: string
  count?: string
  detail?: string
  light: string
  lightDeep: string
}

interface Props {
  label: string
  doors: DoorItem[]
  sources: HallSources
}

/** Milliseconds a door stays open after the pointer has left it */
const CLOSE_DELAY = 260

/**
 * The doors as plain links on patches of light. While the scene loads, each door
 * is open a crack and widens with the progress. Then the scene takes the place of
 * the patches and moves the links along with its doors.
 */
export function Hall({ label, doors, sources }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const links = useRef<(HTMLAnchorElement | null)[]>([])
  const view = useRef<HallView>(undefined)
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [scene, setScene] = useState<'loading' | 'running' | 'off'>('loading')
  const [open, setOpen] = useState<number>()
  // Only read once, a new array must not restart the scene
  const start = useRef({ doors, sources })

  useEffect(() => {
    const parent = stage.current
    if (!parent) return
    const leaving = new AbortController()
    // Made here and not in JSX: a canvas cannot be used again once its context is freed
    const canvas = document.createElement('canvas')
    parent.append(canvas)

    const stop = () => {
      view.current?.dispose()
      view.current = undefined
      canvas.remove()
      setScene('off')
    }

    import('@/scenes/hall-view')
      .then(({ openHall }) =>
        openHall({
          canvas,
          rooms: start.current.doors.map(({ room }) => room),
          links: links.current.filter((link) => link !== null),
          sources: start.current.sources,
          onProgress: (share) =>
            root.current?.style.setProperty('--progress', String(share)),
          onLost: stop,
          signal: leaving.signal
        })
      )
      .then((opened) => {
        if (leaving.signal.aborted) return opened.dispose()
        view.current = opened
        canvas.addEventListener('pointerdown', opened.pointerDown)
        canvas.addEventListener('pointermove', opened.pointerMove)
        const release = (event: PointerEvent) => {
          const tapped = opened.pointerUp(event)
          if (tapped !== undefined) links.current[tapped]?.click()
        }
        canvas.addEventListener('pointerup', release)
        canvas.addEventListener('pointercancel', release)
        setScene('running')
      })
      .catch((error: unknown) => {
        if (leaving.signal.aborted) return
        // The page works without the scene
        console.warn('The hall stays dark:', error)
        stop()
      })

    return () => {
      leaving.abort()
      clearTimeout(closing.current)
      view.current?.dispose()
      view.current = undefined
      canvas.remove()
    }
  }, [])

  const openDoor = (index: number) => {
    clearTimeout(closing.current)
    setOpen(index)
    view.current?.open(index)
  }

  const closeDoors = () => {
    clearTimeout(closing.current)
    closing.current = setTimeout(() => {
      setOpen(undefined)
      view.current?.open()
    }, CLOSE_DELAY)
  }

  return (
    <div
      ref={root}
      className={styles.hall}
      data-scene={scene}
      style={{ '--count': doors.length } as CSSProperties}
    >
      <noscript>
        {/* Nothing will ever load here, so the doors stand open */}
        <style>{'[data-scene]{--progress:1!important}'}</style>
      </noscript>
      <div ref={stage} className={styles.stage} aria-hidden="true">
        {doors.map(({ room, light, lightDeep }, index) => (
          <span
            key={room}
            className={styles.patch}
            style={
              {
                '--index': index,
                '--light': light,
                '--deep': lightDeep
              } as CSSProperties
            }
          />
        ))}
      </div>
      <nav
        className={styles.doors}
        aria-label={label}
        onPointerLeave={closeDoors}
      >
        <ul>
          {doors.map(({ room, href, name, count, detail }, index) => (
            <li key={room}>
              <Link
                ref={(link) => {
                  links.current[index] = link
                }}
                className={`${styles.door} ${open === index ? styles.open : ''}`}
                href={href}
                style={{ '--index': index } as CSSProperties}
                onPointerEnter={() => openDoor(index)}
                onFocus={() => openDoor(index)}
                onBlur={closeDoors}
              >
                <span className={styles.label}>
                  <span className={styles.room}>{name}</span>{' '}
                  {count && (
                    <span className={styles.count}>
                      {count}
                      {detail && (
                        <span className={styles.detail}>, {detail}</span>
                      )}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  type CSSProperties,
  type MouseEvent,
  useEffect,
  useRef,
  useState
} from 'react'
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
 * The doors as plain links on patches of light. If the browser can do it, the
 * scene takes the place of the patches and moves the links along with its doors.
 */
export function Hall({ label, doors, sources }: Props) {
  const router = useRouter()
  const stage = useRef<HTMLDivElement>(null)
  const links = useRef<(HTMLAnchorElement | null)[]>([])
  const view = useRef<HallView>(undefined)
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [lit, setLit] = useState(false)
  const [open, setOpen] = useState<number>()
  const [entering, setEntering] = useState(false)
  // Only read once, a new array must not restart the scene
  const start = useRef({ doors, sources })

  useEffect(() => {
    const parent = stage.current
    if (!parent) return
    let gone = false
    // Made here and not in JSX: a canvas cannot be used again once its context is freed
    const canvas = document.createElement('canvas')
    parent.append(canvas)

    const stop = () => {
      view.current?.dispose()
      view.current = undefined
      canvas.remove()
      setLit(false)
    }

    import('@/scenes/hall-view')
      .then(({ openHall }) =>
        openHall({
          canvas,
          rooms: start.current.doors.map(({ room }) => room),
          links: links.current.filter((link) => link !== null),
          sources: start.current.sources,
          onLost: stop
        })
      )
      .then((opened) => {
        if (gone) return opened.dispose()
        view.current = opened
        canvas.addEventListener('pointerdown', opened.pointerDown)
        canvas.addEventListener('pointermove', opened.pointerMove)
        const release = (event: PointerEvent) => {
          const tapped = opened.pointerUp(event)
          if (tapped !== undefined) links.current[tapped]?.click()
        }
        canvas.addEventListener('pointerup', release)
        canvas.addEventListener('pointercancel', release)
        setLit(true)
      })
      .catch((error: unknown) => {
        // The page works without the scene
        console.warn('The hall stays dark:', error)
        canvas.remove()
      })

    return () => {
      gone = true
      clearTimeout(closing.current)
      stop()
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

  /** Walks through the door first and changes the page then */
  const enter = (event: MouseEvent, index: number, href: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (entering) return event.preventDefault()
    const seconds = view.current?.enter(index)
    if (!seconds) return
    event.preventDefault()
    setOpen(index)
    setEntering(true)
    setTimeout(() => router.push(href), seconds * 1000)
  }

  return (
    <div
      className={[styles.hall, lit && styles.lit, entering && styles.entering]
        .filter(Boolean)
        .join(' ')}
      style={{ '--count': doors.length } as CSSProperties}
    >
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
                onClick={(event) => enter(event, index, href)}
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

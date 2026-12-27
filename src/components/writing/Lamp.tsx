'use client'

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from 'react'
import { LightGap } from '@/components/scene/LightGap'
import type { Locale } from '@/config/locales'
import type { LampView } from '@/scenes/lamp-view'
import styles from './Lamp.module.css'

export interface Opening {
  /** Anchor of the whole text */
  id: string
  title: string
  /** Kind and year */
  details: string
  text: string
  lang?: Locale
}

interface Props {
  /** Name of the room, embossed in the paper */
  title: string
  openings: Opening[]
  texts: { label: string; readOn: string; another: string }
  /** The title as a heading */
  children: ReactNode
}

/** Head of "Writing": the beginning of a text, embossed in paper under a reading lamp. */
export function Lamp({ title, openings, texts, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const view = useRef<LampView>(undefined)
  const [scene, setScene] = useState<'loading' | 'running' | 'off'>('loading')
  const [index, setIndex] = useState(0)
  // Only read once, another beginning must not restart the scene
  const first = useRef(openings[0]?.text ?? '')
  const opening = openings[index]

  useEffect(() => {
    const parent = stage.current
    if (!parent) return
    const leaving = new AbortController()
    const { signal } = leaving
    // Made here and not in JSX: a canvas cannot be used again once its context is freed
    const canvas = document.createElement('canvas')
    parent.append(canvas)

    const stop = () => {
      view.current?.dispose()
      view.current = undefined
      canvas.remove()
    }

    import('@/scenes/lamp-view')
      .then(({ openLamp }) =>
        openLamp({
          canvas,
          title,
          opening: first.current,
          onProgress: (share) =>
            parent.style.setProperty('--progress', String(share)),
          onLost() {
            stop()
            setScene('off')
          },
          signal
        })
      )
      .then((opened) => {
        if (signal.aborted) return opened.dispose()
        view.current = opened
        canvas.addEventListener('pointermove', opened.pointerMove)
        canvas.addEventListener('pointerdown', opened.pointerMove)
        canvas.addEventListener('pointerleave', opened.pointerLeave)
        setScene('running')
      })
      .catch((error: unknown) => {
        if (signal.aborted) return
        // The same words are there as plain text
        console.warn('The lamp stays off:', error)
        canvas.remove()
        setScene('off')
      })

    return () => {
      leaving.abort()
      stop()
    }
  }, [title])

  if (!opening) return <section className={styles.hero}>{children}</section>

  const showAnother = () => {
    const next = (index + 1) % openings.length
    setIndex(next)
    view.current?.setOpening(openings[next]?.text ?? '')
  }

  return (
    <section
      className={`${styles.hero} ${scene === 'running' ? styles.running : ''}`}
      aria-label={texts.label}
    >
      <div ref={stage} className={styles.stage} aria-hidden="true">
        <LightGap open={scene !== 'loading'} />
      </div>
      <div
        className={styles.words}
        style={{ '--letters': title.length } as CSSProperties}
      >
        {children}
        <p aria-live="polite" lang={opening.lang}>
          {opening.text}
        </p>
      </div>
      <div className={styles.below}>
        <h2 lang={opening.lang}>
          {opening.title}
          <span>{opening.details}</span>
        </h2>
        <a className={styles.solid} href={`#${opening.id}`}>
          {texts.readOn}
        </a>
        {openings.length > 1 && (
          <button type="button" data-scripted onClick={showAnother}>
            {texts.another}
          </button>
        )}
      </div>
    </section>
  )
}

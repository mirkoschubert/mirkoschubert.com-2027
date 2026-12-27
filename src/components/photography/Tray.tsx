'use client'

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from 'react'
import { LightGap } from '@/components/scene/LightGap'
import type { TrayView } from '@/scenes/tray-view'
import type { Photo } from './load-photos'
import { Printed } from './Printed'
import styles from './Tray.module.css'

interface Props {
  /** Lies in paper letters on the bottom of the tray */
  title: string
  photos: Photo[]
  texts: { label: string; hint: string; next: string }
  /** The title as a heading */
  children: ReactNode
}

/** Head of "Photography": prints that develop in the tray under the safelight. */
export function Tray({ title, photos, texts, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const view = useRef<TrayView>(undefined)
  const [scene, setScene] = useState<'loading' | 'running' | 'off'>('loading')
  const [index, setIndex] = useState(0)
  // Only read once, a new array must not restart the scene
  const start = useRef(photos)
  const photo = photos[index]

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

    import('@/scenes/tray-view')
      .then(({ openTray }) =>
        openTray({
          canvas,
          title,
          prints: start.current.map(({ print }) => print),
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
        canvas.addEventListener('pointerdown', opened.pointerDown)
        canvas.addEventListener('pointerleave', opened.pointerLeave)
        setScene('running')
      })
      .catch((error: unknown) => {
        if (signal.aborted) return
        // The photos can be seen without the scene
        console.warn('The tray stays dry:', error)
        canvas.remove()
        setScene('off')
      })

    return () => {
      leaving.abort()
      stop()
    }
  }, [title])

  const letters = { '--letters': title.length } as CSSProperties
  if (!photo) {
    return (
      <section className={styles.hero} style={letters}>
        {children}
      </section>
    )
  }

  const showNext = () => {
    const next = (index + 1) % photos.length
    setIndex(next)
    void view.current?.show(next)
  }

  return (
    <section
      className={`${styles.hero} ${scene === 'loading' ? '' : styles[scene]}`}
      aria-label={texts.label}
      style={letters}
    >
      <div ref={stage} className={styles.stage} aria-hidden="true">
        <LightGap open={scene !== 'loading'} />
        {scene === 'off' && (
          <div
            className={styles.flat}
            style={{ aspectRatio: String(photo.shape) }}
          >
            <Printed src={photo.src} sizes="(max-width: 860px) 90vw, 50vw" />
          </div>
        )}
      </div>
      {children}
      <div className={styles.below}>
        <p className={styles.hint} data-scripted hidden={scene === 'off'}>
          {texts.hint}
        </p>
        <div className={styles.print} data-scripted>
          <div aria-live="polite">
            <h2 lang={photo.title.lang}>{photo.title.value}</h2>
            <p>{photo.date}</p>
          </div>
          <button type="button" onClick={showNext}>
            {texts.next}
          </button>
        </div>
      </div>
    </section>
  )
}

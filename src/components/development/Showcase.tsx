'use client'

import Image from 'next/image'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { LocalizedValue } from '@/sanity/localize'
import { LightGap } from '@/components/scene/LightGap'
import type { LayersView, Picture } from '@/scenes/layers-view'
import styles from './Showcase.module.css'

export interface ShowcaseItem {
  name: LocalizedValue<string>
  summary?: LocalizedValue<string>
  /** The finished page */
  picture: Picture
}

interface Props {
  projects: ShowcaseItem[]
  /** Source code for the lowest layer */
  code: string
  texts: {
    label: string
    /** Names of the layers, from the bottom to the top */
    layers: string[]
    next: string
    putTogether: string
    takeApart: string
  }
  /** Title and introduction */
  children: ReactNode
}

/** Head of "Development": a finished website that can be taken apart into its layers. */
export function Showcase({ projects, code, texts, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const names = useRef<(HTMLButtonElement | null)[]>([])
  const lines = useRef<(SVGPathElement | null)[]>([])
  const view = useRef<LayersView>(undefined)
  const [scene, setScene] = useState<'loading' | 'running' | 'off'>('loading')
  const [index, setIndex] = useState(0)
  const [apart, setApart] = useState(true)
  const [layer, setLayer] = useState<number>()
  // Only read once, a new array must not restart the scene
  const start = useRef({ projects, code })
  const project = projects[index]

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
    }

    import('@/scenes/layers-view')
      .then(({ openLayers }) =>
        openLayers({
          canvas,
          pages: start.current.projects.map(({ picture }) => picture),
          code: start.current.code,
          labels: names.current.flatMap((text, i) => {
            const line = lines.current[i]
            return text && line ? [{ text, line }] : []
          }),
          onProgress: (share) =>
            parent.style.setProperty('--progress', String(share)),
          onLost() {
            stop()
            setScene('off')
          },
          signal: leaving.signal
        })
      )
      .then((opened) => {
        if (leaving.signal.aborted) return opened.dispose()
        view.current = opened
        canvas.addEventListener('pointermove', opened.pointerMove)
        setScene('running')
      })
      .catch((error: unknown) => {
        if (leaving.signal.aborted) return
        // The page works without the scene
        console.warn('The layers stay together:', error)
        canvas.remove()
        setScene('off')
      })

    return () => {
      leaving.abort()
      stop()
    }
  }, [])

  if (!project) return <section className={styles.hero}>{children}</section>

  const showNext = () => {
    const next = (index + 1) % projects.length
    setIndex(next)
    void view.current?.show(next)
  }
  const toggle = () => {
    setApart(!apart)
    view.current?.setApart(!apart)
  }
  const highlight = (value?: number) => {
    setLayer(value)
    view.current?.highlight(value)
  }

  return (
    <section
      className={`${styles.hero} ${scene === 'running' ? styles.running : ''}`}
      aria-label={texts.label}
    >
      <div ref={stage} className={styles.stage} aria-hidden="true">
        <LightGap open={scene !== 'loading'} />
        {scene === 'off' && (
          <Image
            className={styles.flat}
            src={project.picture.small}
            alt=""
            width={1080}
            height={608}
            unoptimized
          />
        )}
      </div>
      {children}
      <div className={styles.names}>
        <svg aria-hidden="true">
          {texts.layers.map((name, i) => (
            <path
              key={name}
              ref={(line) => {
                lines.current[i] = line
              }}
            />
          ))}
        </svg>
        {/* From the top to the bottom, as they are seen */}
        {texts.layers
          .map((name, i) => (
            <button
              key={name}
              ref={(button) => {
                names.current[i] = button
              }}
              type="button"
              aria-pressed={layer === i}
              onPointerEnter={() => highlight(i)}
              onPointerLeave={() => highlight()}
              onFocus={() => highlight(i)}
              onBlur={() => highlight()}
              onClick={() => highlight(i)}
            >
              {name}
            </button>
          ))
          .reverse()}
      </div>
      <div className={styles.project}>
        <div aria-live="polite">
          <h2 lang={project.name.lang}>{project.name.value}</h2>
          {project.summary && (
            <p lang={project.summary.lang}>{project.summary.value}</p>
          )}
        </div>
        <div className={styles.buttons}>
          <button type="button" className={styles.solid} onClick={showNext}>
            {texts.next}
          </button>
          {scene !== 'off' && (
            <button type="button" className={styles.outline} onClick={toggle}>
              {apart ? texts.putTogether : texts.takeApart}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

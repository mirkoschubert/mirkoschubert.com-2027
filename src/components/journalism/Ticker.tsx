'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'
import { LightGap } from '@/components/scene/LightGap'
import type { TickerView } from '@/scenes/ticker-view'
import styles from './Ticker.module.css'

interface Props {
  title: string
  /** Headlines of each client, those with the most first */
  headlines: string[][]
  texts: { label: string; stop: string; go: string }
  /** The title as a heading, and the introduction */
  children: ReactNode
}

/** Head of "Journalism": headlines around the corner of a building at night. */
export function Ticker({ title, headlines, texts, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const view = useRef<TickerView>(undefined)
  const [scene, setScene] = useState<'loading' | 'running' | 'off'>('loading')
  const [stopped, setStopped] = useState(false)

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

    import('@/scenes/ticker-view')
      .then(({ openTicker }) =>
        openTicker({
          canvas,
          title,
          headlines,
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
        canvas.addEventListener('pointerleave', opened.pointerLeave)
        setStopped(false)
        setScene('running')
      })
      .catch((error: unknown) => {
        if (signal.aborted) return
        // The title is there as plain text, the headlines are in the list below
        console.warn('The tickers stay off:', error)
        canvas.remove()
        setScene('off')
      })

    return () => {
      leaving.abort()
      stop()
    }
  }, [title, headlines])

  const toggle = () => {
    setStopped(!stopped)
    view.current?.setStopped(!stopped)
  }

  return (
    <section
      className={`${styles.hero} ${scene === 'running' ? styles.running : ''}`}
      aria-label={texts.label}
    >
      <div ref={stage} className={styles.stage} aria-hidden="true">
        <LightGap open={scene !== 'loading'} />
      </div>
      {children}
      <button type="button" onClick={toggle}>
        {stopped ? texts.go : texts.stop}
      </button>
    </section>
  )
}

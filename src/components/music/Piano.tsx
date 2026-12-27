'use client'

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from 'react'
import { LightGap } from '@/components/scene/LightGap'
import type { PianoView } from '@/scenes/piano-view'
import { readNotes } from '@/scenes/notes'
import { cssColors } from './album-colors'
import { formatTime } from './format'
import { PlayIcon } from './PlayIcon'
import { usePlayer } from './PlayerProvider'
import styles from './Piano.module.css'

interface Texts {
  label: string
  hint: string
  play: string
  pause: string
  next: string
  position: string
  positionOf: string
  failed: string
}

interface Props {
  /** Set in brass into the fallboard */
  title: string
  texts: Texts
  /** The title as a heading */
  children: ReactNode
}

/** Head of "Music": a piano that plays along with the tracks and can be played. */
export function Piano({ title, texts, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const { track, playing, started, failed, player, toggle, next } = usePlayer()
  const [view, setView] = useState<PianoView>()
  const [scene, setScene] = useState<'loading' | 'running' | 'off'>('loading')
  // Only read once, another track must not restart the scene
  const firstColors = useRef(track.colors)

  useEffect(() => {
    const parent = stage.current
    if (!parent) return
    const leaving = new AbortController()
    const { signal } = leaving
    let opened: PianoView | undefined
    // Made here and not in JSX: a canvas cannot be used again once its context is freed
    const canvas = document.createElement('canvas')
    parent.append(canvas)

    const stop = () => {
      opened?.dispose()
      opened = undefined
      canvas.remove()
      setView(undefined)
    }

    import('@/scenes/piano-view')
      .then(({ openPiano }) =>
        openPiano({
          canvas,
          title,
          colors: firstColors.current,
          player,
          onProgress: (share) =>
            parent.style.setProperty('--progress', String(share)),
          onLost() {
            stop()
            setScene('off')
          },
          signal
        })
      )
      .then((ready) => {
        if (signal.aborted) return ready.dispose()
        opened = ready
        canvas.addEventListener('pointermove', ready.pointerMove)
        canvas.addEventListener('pointerdown', ready.pointerDown)
        canvas.addEventListener('pointerup', ready.pointerUp)
        canvas.addEventListener('pointerleave', ready.pointerLeave)
        canvas.addEventListener('pointercancel', ready.pointerLeave)
        setView(ready)
        setScene('running')
      })
      .catch((error: unknown) => {
        if (signal.aborted) return
        // Tracks can be played without the scene
        console.warn('The piano stays away:', error)
        canvas.remove()
        setScene('off')
      })

    return () => {
      leaving.abort()
      stop()
    }
  }, [player, title])

  useEffect(() => view?.setColors(track.colors), [view, track])
  useEffect(() => view && player.listen({ onTime: view.wake }), [view, player])
  useEffect(() => view?.wake(), [view, playing])

  // The keystrokes load when a track is first played
  const wanted = started ? track.notes : undefined
  useEffect(() => {
    if (!view || !wanted) return
    const leaving = new AbortController()
    view.setNotes([])
    fetch(wanted, { signal: leaving.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`${wanted}: ${response.status}`)
        return response.text()
      })
      .then((packed) => view.setNotes(readNotes(packed)))
      .catch((error: unknown) => {
        if (!leaving.signal.aborted) console.warn('The keys rest:', error)
      })
    return () => leaving.abort()
  }, [view, wanted])

  return (
    <section
      className={`${styles.hero} ${scene === 'loading' ? '' : styles[scene]}`}
      aria-label={texts.label}
      data-piano
      style={
        {
          '--accent': `light-dark(var(--fg), ${cssColors(track.colors)['--light-a']})`
        } as CSSProperties
      }
    >
      <div ref={stage} className={styles.stage} aria-hidden="true">
        <LightGap open={scene !== 'loading'} />
      </div>
      {children}
      <p className={styles.hint} data-player hidden={scene === 'off'}>
        {texts.hint}
      </p>
      <div className={styles.player} data-player>
        <button
          type="button"
          className={styles.play}
          aria-label={playing ? texts.pause : texts.play}
          onClick={() => toggle(track)}
        >
          <PlayIcon playing={playing} />
        </button>
        <div className={styles.track} aria-live="polite">
          <h2>{track.title}</h2>
          <p>{failed ? texts.failed : track.from}</p>
        </div>
        <Timeline label={texts.position} valueText={texts.positionOf} />
        <button type="button" className={styles.next} onClick={next}>
          {texts.next}
        </button>
      </div>
    </section>
  )
}

/** Shows how far the track is and jumps to another place */
function Timeline({ label, valueText }: { label: string; valueText: string }) {
  const { track, started, player } = usePlayer()
  const [now, setNow] = useState(0)
  const all = track.seconds ?? 0
  useEffect(
    () => player.listen({ onTime: (seconds) => setNow(Math.floor(seconds)) }),
    [player]
  )

  return (
    <input
      type="range"
      className={styles.timeline}
      min={0}
      max={Math.floor(all)}
      step={1}
      value={now}
      disabled={!started || !all}
      aria-label={label}
      aria-valuetext={valueText
        .replace('{now}', formatTime(now))
        .replace('{all}', formatTime(all))}
      onChange={(event) => player.seek(Number(event.target.value))}
    />
  )
}

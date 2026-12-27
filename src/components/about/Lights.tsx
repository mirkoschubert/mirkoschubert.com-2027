'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState
} from 'react'
import { LightGap } from '@/components/scene/LightGap'
import type { LocalizedValue } from '@/sanity/localize'
import type { LightsView } from '@/scenes/lights-view'
import styles from './Lights.module.css'

export interface Role {
  id: string
  /** Like "Musician" */
  name: LocalizedValue<string>
  text?: LocalizedValue<string>
  /** The room it belongs to */
  href: string
  goTo: string
  color: string
}

interface Props {
  title: string
  intro?: LocalizedValue<string>
  roles: Role[]
  texts: { label: string; portrait: string; all: string; one: string }
  /** The title as a heading */
  children: ReactNode
}

const FIGURE = '/portrait.webp'

/** Head of "About me": one light for each room throws the same figure onto the wall. */
export function Lights({ title, intro, roles, texts, children }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const view = useRef<LightsView>(undefined)
  const [scene, setScene] = useState<'loading' | 'running' | 'off'>('loading')
  /** The only light that is on */
  const [only, setOnly] = useState<number>()
  const count = roles.length
  const role = only === undefined ? undefined : roles[only]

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

    import('@/scenes/lights-view')
      .then(({ openLights }) =>
        openLights({
          canvas,
          title,
          figure: FIGURE,
          count,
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
        setOnly(undefined)
        setScene('running')
      })
      .catch((error: unknown) => {
        if (signal.aborted) return
        // Title and portrait are there as plain text and picture
        console.warn('The lights stay off:', error)
        canvas.remove()
        setScene('off')
      })

    return () => {
      leaving.abort()
      stop()
    }
  }, [title, count])

  const choose = (index: number) => {
    const next = only === index ? undefined : index
    setOnly(next)
    view.current?.setOnly(next)
  }

  const text = role ? role.text : intro

  return (
    <section
      className={`${styles.hero} ${scene === 'running' ? styles.running : ''}`}
      aria-label={title}
    >
      <div ref={stage} className={styles.stage}>
        <Image
          className={styles.portrait}
          src={FIGURE}
          alt={texts.portrait}
          width={1040}
          height={1020}
          priority
          unoptimized
        />
        <LightGap open={scene !== 'loading'} />
      </div>
      <div
        className={styles.title}
        style={{ '--letters': title.length } as CSSProperties}
      >
        {children}
      </div>
      <div className={styles.about}>
        <div className={styles.text} aria-live="polite">
          <p lang={text?.lang}>{text?.value}</p>
          {role && <Link href={role.href}>{role.goTo}</Link>}
        </div>
        <div
          className={styles.roles}
          role="group"
          aria-label={texts.label}
          data-scripted
        >
          {roles.map(({ id, name, color }, i) => (
            <button
              key={id}
              type="button"
              lang={name.lang}
              className={role && role.id !== id ? styles.off : ''}
              style={{ '--accent': color } as CSSProperties}
              aria-pressed={only === i}
              onClick={() => choose(i)}
            >
              {name.value}
            </button>
          ))}
        </div>
        <p className={styles.hint} data-scripted>
          {role ? texts.one : texts.all}
        </p>
      </div>
    </section>
  )
}

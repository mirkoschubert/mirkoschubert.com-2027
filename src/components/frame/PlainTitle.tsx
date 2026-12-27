import type { ReactNode } from 'react'
import styles from './PlainTitle.module.css'

/** Title as plain text: without WebGL, and for every room that has no scene yet. */
export function PlainTitle({
  title,
  intro,
  children
}: {
  title: string
  intro?: string
  children?: ReactNode
}) {
  return (
    <section className={styles.hero}>
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
      {children}
    </section>
  )
}

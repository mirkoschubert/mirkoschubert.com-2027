import type { ReactNode } from 'react'
import styles from './Window.module.css'

/**
 * Light falls through a window onto the wall next to the title. With blinds they
 * come down once and close further when someone gets near. Drawn in CSS alone.
 */
export function Window({
  blinds = false,
  children
}: {
  blinds?: boolean
  children: ReactNode
}) {
  return (
    <section className={styles.wall} data-blinds={blinds}>
      <div className={styles.light} aria-hidden="true">
        <div className={styles.haze}>
          <div className={styles.panes} />
        </div>
        <div className={styles.sharp}>
          <div className={styles.panes} />
        </div>
      </div>
      <div className={styles.title}>{children}</div>
    </section>
  )
}

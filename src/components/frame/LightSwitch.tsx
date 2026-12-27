'use client'

import styles from './Switches.module.css'

function toggle() {
  const root = document.documentElement
  const light = root.dataset.light === 'on' ? 'off' : 'on'
  root.dataset.light = light
  try {
    localStorage.setItem('light', light)
  } catch {
    // Storage can be blocked, the switch then works for this page only
  }
}

/** Both labels are in the document, CSS shows the matching one. So there is nothing to hydrate. */
export function LightSwitch({ on, off }: { on: string; off: string }) {
  return (
    <button type="button" className={styles.light} onClick={toggle}>
      <span className={styles.rocker} aria-hidden="true" />
      <span className={styles.whenDark}>{on}</span>
      <span className={styles.whenLight}>{off}</span>
    </button>
  )
}

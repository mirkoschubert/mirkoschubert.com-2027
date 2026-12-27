'use client'

import { type ReactNode, useEffect, useRef } from 'react'
import styles from './Header.module.css'

/** On phones the list scrolls sideways, so bring the current room into view. */
export function Navigation({
  label,
  children
}: {
  label: string
  children: ReactNode
}) {
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = nav.current
    const current = element?.querySelector<HTMLElement>('[aria-current]')
    if (!element || !current) return
    const { left, width } = current.getBoundingClientRect()
    element.scrollLeft += left + width / 2 - element.clientWidth / 2
  }, [])

  return (
    <nav ref={nav} className={styles.nav} aria-label={label}>
      <ul>{children}</ul>
    </nav>
  )
}

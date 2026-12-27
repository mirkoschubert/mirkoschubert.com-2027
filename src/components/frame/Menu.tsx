'use client'

import { type MouseEvent, type ReactNode, useRef } from 'react'
import styles from './Menu.module.css'

interface Props {
  open: string
  close: string
  /** Links and switches, rendered on the server */
  children: ReactNode
}

/**
 * Menu for small screens. A native dialog brings the focus handling, the Escape
 * key and an inert page behind it.
 */
export function Menu({ open, close, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  /** A link to another page takes the menu along, one to this page has to close it */
  const closeAfterLink = (event: MouseEvent) => {
    if ((event.target as Element).closest('a')) dialog.current?.close()
  }

  return (
    <div className={styles.menu}>
      <button
        type="button"
        className={styles.toggle}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {open}
        <span className={styles.bars} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        className={styles.panel}
        aria-label={open}
        onClick={closeAfterLink}
      >
        <button
          type="button"
          className={`${styles.toggle} ${styles.close}`}
          onClick={() => dialog.current?.close()}
        >
          {close}
          <span className={styles.cross} aria-hidden="true" />
        </button>
        {children}
      </dialog>
    </div>
  )
}

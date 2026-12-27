import type { CSSProperties, ReactNode } from 'react'
import { currentLocale } from '@/config/current-locale'
import type { SitePage, ThemedColor } from '@/config/rooms'
import { texts } from '@/texts'
import styles from './Frame.module.css'

const pair = (color?: ThemedColor) =>
  color && `light-dark(${color.light}, ${color.dark})`

/** Outer shell of every page. Sets the colours of the room for everything inside. */
export async function Frame({
  page,
  className = '',
  children
}: {
  page: SitePage
  className?: string
  children: ReactNode
}) {
  const locale = await currentLocale()
  const { bg, fg, muted, line } = page.palette
  const colors = {
    '--bg': pair(bg),
    '--fg': pair(fg),
    '--muted': pair(muted),
    '--line': pair(line),
    '--glow-color': page.light
  } as CSSProperties

  return (
    <div className={`${styles.frame} ${className}`} style={colors}>
      <a className={styles.skip} href="#content">
        {texts[locale].skip}
      </a>
      {children}
    </div>
  )
}

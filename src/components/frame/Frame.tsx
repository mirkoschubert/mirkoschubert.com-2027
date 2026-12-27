import type { CSSProperties, ReactNode } from 'react'
import { currentLocale } from '@/config/current-locale'
import type { SitePage, ThemedColor } from '@/config/rooms'
import { describePage, type Thing } from '@/config/structured-data'
import { texts } from '@/texts'
import styles from './Frame.module.css'

const pair = (color?: ThemedColor) =>
  color && `light-dark(${color.light}, ${color.dark})`

/** Outer shell of every page. Sets the colours of the room for everything inside. */
export async function Frame({
  page,
  className = '',
  content,
  children
}: {
  page: SitePage
  className?: string
  /** What the page shows, for search engines */
  content?: Thing[]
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Texts from the Studio must not be able to close the script
          __html: JSON.stringify(describePage(page, locale, content)).replace(
            /</g,
            '\\u003c'
          )
        }}
      />
      {children}
    </div>
  )
}

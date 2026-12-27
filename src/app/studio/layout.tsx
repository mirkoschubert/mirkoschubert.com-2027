import type { ReactNode } from 'react'

/** A root layout of its own: the Studio shares neither styles nor fonts with the website. */
export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  )
}

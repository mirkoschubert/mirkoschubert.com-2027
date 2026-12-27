import type { ComponentProps } from 'react'

/** Element in the layout that says "opens in a new tab" to screen readers */
export const NEW_TAB_HINT = 'new-tab-hint'

/** Every link that leaves this website. Opens in a new tab, so that the room stays open. */
export function ExternalLink(props: ComponentProps<'a'>) {
  return (
    <a
      {...props}
      target="_blank"
      rel="noopener"
      aria-describedby={NEW_TAB_HINT}
    />
  )
}

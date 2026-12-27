import { PortableText, type PortableTextComponents } from 'next-sanity'
import type { ComponentProps } from 'react'
import { ExternalLink } from './ExternalLink'

const components: PortableTextComponents = {
  marks: {
    link: ({ value, children }) => {
      const href = String(value?.href ?? '')
      if (/^https?:/.test(href)) {
        return <ExternalLink href={href}>{children}</ExternalLink>
      }
      // Nothing but known kinds of addresses, never "javascript:"
      if (/^(mailto:|tel:|\/(?![/\\])|#)/.test(href)) {
        return <a href={href}>{children}</a>
      }
      return <>{children}</>
    }
  }
}

/** Text from the Studio with its links */
export function RichText({
  value
}: Pick<ComponentProps<typeof PortableText>, 'value'>) {
  return <PortableText value={value} components={components} />
}

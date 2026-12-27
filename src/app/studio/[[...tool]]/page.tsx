import type { Metadata } from 'next'
import { metadata as studioMetadata, NextStudio } from 'next-sanity/studio'
import config from '../../../../sanity.config'

export const dynamic = 'force-static'

export { viewport } from 'next-sanity/studio'
export const metadata: Metadata = {
  ...studioMetadata,
  title: 'Studio - mirkoschubert.com'
}

export default function StudioPage() {
  return <NextStudio config={config} />
}

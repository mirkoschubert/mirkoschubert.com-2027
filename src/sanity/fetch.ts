import { type ClientReturn, createClient } from 'next-sanity'
import { dataset, projectId } from './project'

// No CDN: pages are static and only ask again after a change, then they need
// the new content right away.
const client = createClient({
  projectId,
  dataset,
  apiVersion: '2026-12-01',
  useCdn: false,
  perspective: 'published'
})

const ONE_DAY = 86400

/**
 * Runs a query on the server. "types" are the document types it reads. The
 * webhook refreshes them by name, once a day they refresh on their own.
 */
export function sanityFetch<const Query extends string>(
  query: Query,
  types: string[]
): Promise<ClientReturn<Query>> {
  return client.fetch(
    query,
    {},
    { cache: 'force-cache', next: { tags: types, revalidate: ONE_DAY } }
  )
}

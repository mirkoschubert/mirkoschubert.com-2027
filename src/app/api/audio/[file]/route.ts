import type { NextRequest } from 'next/server'
import { dataset, projectId } from '@/sanity/project'

/** Answers stay short, the browser asks for more as it plays along */
const MAX_BYTES = 1024 * 1024
const PASSED_ON = [
  'accept-ranges',
  'content-length',
  'content-range',
  'content-type',
  'etag'
]

/**
 * Hands out the tracks from Sanity. A rewrite would be shorter, but it tells
 * Sanity the address of the visitor.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<'/api/audio/[file]'>
) {
  const { file } = await params
  if (!/^[0-9a-f]{40}\.mp3$/.test(file)) {
    return new Response(null, { status: 404 })
  }

  const range = shorten(request.headers.get('range'))
  const source = await fetch(
    `https://cdn.sanity.io/files/${projectId}/${dataset}/${file}`,
    {
      headers: range ? { Range: range } : {},
      cache: 'no-store',
      signal: request.signal
    }
  )

  const headers = new Headers()
  for (const name of PASSED_ON) {
    const value = source.headers.get(name)
    if (value) headers.set(name, value)
  }
  // The name of a file changes with its content
  headers.set(
    'Cache-Control',
    source.ok ? 'public, max-age=31536000, immutable' : 'no-store'
  )
  // Other websites cannot embed the tracks at our expense
  headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  return new Response(source.body, { status: source.status, headers })
}

function shorten(range: string | null) {
  const [, from, to] = range?.match(/^bytes=(\d+)-(\d*)$/) ?? []
  if (!from) return range
  const last = Number(from) + MAX_BYTES - 1
  return `bytes=${from}-${to ? Math.min(Number(to), last) : last}`
}

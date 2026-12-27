import { revalidateTag } from 'next/cache'
import type { NextRequest } from 'next/server'
import { parseBody } from 'next-sanity/webhook'

/** Called by a Sanity webhook with the projection { _type }. */
export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    return Response.json({ message: 'Secret is not set' }, { status: 500 })
  }

  // The client bypasses the CDN, so there is no need to wait for it
  const { isValidSignature, body } = await parseBody<{ _type?: string }>(
    request,
    secret,
    false
  )
  if (!isValidSignature) {
    return Response.json({ message: 'Invalid signature' }, { status: 401 })
  }
  if (!body?._type) {
    return Response.json({ message: 'Missing _type' }, { status: 400 })
  }

  // The next visitor already gets the new version, not the one after
  revalidateTag(body._type, { expire: 0 })
  return Response.json({ revalidated: body._type })
}

import type { Metadata } from 'next'
import { PlainPage } from '@/components/frame/PlainPage'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { rooms } from '@/config/rooms'

type Props = PageProps<'/[locale]/[room]'>

// Serves every room that has no folder of its own yet.
// app/[locale]/music/page.tsx, for example, takes over as soon as it exists.

export const dynamicParams = false
export const generateStaticParams = () =>
  rooms.map(({ path }) => ({ room: path.en }))

async function findRoom(params: Props['params']) {
  const { room } = await params
  // dynamicParams lets only existing rooms through
  return rooms.find(({ path }) => path.en === room)!
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(await findRoom(params))
}

export default async function RoomPage({ params }: Props) {
  const room = await findRoom(params)
  const locale = await currentLocale()
  return <PlainPage page={room} intro={room.intro?.[locale]} />
}

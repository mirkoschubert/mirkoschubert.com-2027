import type { Metadata } from 'next'
import { PlainPage } from '@/components/frame/PlainPage'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { roomOf, rooms } from '@/config/rooms'

type Props = PageProps<'/[locale]/[room]'>

// Serves every room that has no folder of its own yet. As soon as a room gets
// one, like app/[locale]/development, add it here.
const ownFolder = [
  'development',
  'music',
  'photography',
  'writing',
  'journalism'
]

export const dynamicParams = false
export const generateStaticParams = () =>
  rooms
    .filter(({ path }) => !ownFolder.includes(path.en))
    .map(({ path }) => ({ room: path.en }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(roomOf((await params).room))
}

export default async function RoomPage({ params }: Props) {
  const room = roomOf((await params).room)
  const locale = await currentLocale()
  return <PlainPage page={room} intro={room.intro?.[locale]} />
}

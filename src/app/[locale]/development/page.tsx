import { Projects } from '@/components/development/Projects'
import { PlainPage } from '@/components/frame/PlainPage'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { roomOf } from '@/config/rooms'

const room = roomOf('development')

export const generateMetadata = () => pageMetadata(room)

export default async function DevelopmentPage() {
  const locale = await currentLocale()
  return (
    <PlainPage page={room} intro={room.intro?.[locale]}>
      <Projects />
    </PlainPage>
  )
}

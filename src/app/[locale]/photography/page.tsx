import { Footer } from '@/components/frame/Footer'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { Gallery } from '@/components/photography/Gallery'
import {
  describePhotos,
  loadPhotos
} from '@/components/photography/load-photos'
import roomStyles from '@/components/photography/Room.module.css'
import { Tray } from '@/components/photography/Tray'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { roomOf } from '@/config/rooms'
import { texts } from '@/texts'

/** Photos that take turns in the tray */
const IN_THE_TRAY = 12

const room = roomOf('photography')

export const generateMetadata = () => pageMetadata(room)

export default async function PhotographyPage() {
  const locale = await currentLocale()
  const t = texts[locale]
  const photos = await loadPhotos()

  return (
    <Frame
      page={room}
      className={roomStyles.room}
      content={describePhotos(photos, locale)}
    >
      <Header page={room} />
      <main id="content" tabIndex={-1}>
        <noscript>
          <style>{'[data-scripted]{display:none}'}</style>
        </noscript>
        <Tray
          title={room.name[locale]}
          photos={photos.slice(0, IN_THE_TRAY)}
          texts={t.tray}
        >
          <h1>{room.name[locale]}</h1>
        </Tray>
        <Gallery photos={photos} texts={t.gallery} />
      </main>
      <Footer page={room} />
    </Frame>
  )
}

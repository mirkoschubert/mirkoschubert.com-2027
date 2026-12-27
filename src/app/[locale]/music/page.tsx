import { Footer } from '@/components/frame/Footer'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { Albums } from '@/components/music/Albums'
import albumStyles from '@/components/music/Albums.module.css'
import { describeAlbums, loadAlbums } from '@/components/music/load-albums'
import { Piano } from '@/components/music/Piano'
import { PlayerProvider } from '@/components/music/PlayerProvider'
import { ExternalLink } from '@/components/text/ExternalLink'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { roomOf } from '@/config/rooms'
import { texts } from '@/texts'

const room = roomOf('music')

export const generateMetadata = () => pageMetadata(room)

export default async function MusicPage() {
  const locale = await currentLocale()
  const t = texts[locale]
  const albums = await loadAlbums()

  return (
    <Frame page={room} content={describeAlbums(albums)}>
      <Header page={room} />
      <main id="content" tabIndex={-1}>
        <noscript>
          <style>
            {'[data-player]{display:none}[data-piano]{height:auto!important}'}
          </style>
        </noscript>
        <PlayerProvider tracks={albums.flatMap(({ tracks }) => tracks)}>
          <Piano title={room.name[locale]} texts={t.piano}>
            <h1>{room.name[locale]}</h1>
          </Piano>
          <p className={albumStyles.label}>
            <span>
              {t.albums.label}{' '}
              <ExternalLink href="https://musikuss-records.com">
                MUSIKUSS RECORDS
              </ExternalLink>
              {t.albums.labelNote}
            </span>
          </p>
          <Albums albums={albums} />
        </PlayerProvider>
        <p className={albumStyles.credit}>
          {t.albums.keysBy}{' '}
          <ExternalLink href="https://creativecommons.org/licenses/by/3.0/">
            CC BY 3.0
          </ExternalLink>
        </p>
      </main>
      <Footer page={room} />
    </Frame>
  )
}

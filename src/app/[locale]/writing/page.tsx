import { Footer } from '@/components/frame/Footer'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { ComingBook } from '@/components/writing/ComingBook'
import { Lamp } from '@/components/writing/Lamp'
import { loadWritings, pickOpenings } from '@/components/writing/load-writings'
import readerStyles from '@/components/writing/Reader.module.css'
import { Writings } from '@/components/writing/Writings'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { roomOf } from '@/config/rooms'
import { texts } from '@/texts'

const room = roomOf('writing')

export const generateMetadata = () => pageMetadata(room)

export default async function WritingPage() {
  const locale = await currentLocale()
  const t = texts[locale]
  const writings = await loadWritings()

  return (
    <Frame page={room}>
      <Header page={room} />
      <main id="content" tabIndex={-1}>
        <noscript>
          <style>{`[data-scripted]{display:none!important}.${readerStyles.hidden}{display:block!important;margin-top:90px}.${readerStyles.texts} article{position:static}`}</style>
        </noscript>
        <Lamp
          title={room.name[locale]}
          openings={pickOpenings(writings).map(
            ({ id, title, category, year, opening }) => ({
              id,
              title: title.value,
              details: `${t.reader.kinds[category][0]}, ${year}`,
              text: opening,
              lang: title.lang
            })
          )}
          texts={t.lamp}
        >
          <h1>{room.name[locale]}</h1>
        </Lamp>
        <Writings writings={writings} />
        <ComingBook {...t.books} />
      </main>
      <Footer page={room} />
    </Frame>
  )
}

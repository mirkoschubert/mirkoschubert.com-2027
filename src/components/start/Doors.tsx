import { loadShowcase } from '@/components/development/load-projects'
import { currentLocale } from '@/config/current-locale'
import { hrefOf } from '@/config/pages'
import { rooms } from '@/config/rooms'
import { sanityFetch } from '@/sanity/fetch'
import { sceneImage } from '@/sanity/image'
import { localize } from '@/sanity/localize'
import { COUNTS_QUERY, DOORS_QUERY } from '@/sanity/queries'
import { layersSource } from '@/scenes/source-code'
import { texts } from '@/texts'
import { Hall } from './Hall'

const PHOTO_WIDTH = 1080
/** Characters that fit behind the door */
const STORY_LENGTH = 300

/** One door per room, with a glimpse of what is behind it */
export async function Doors() {
  const locale = await currentLocale()
  const t = texts[locale]
  const [counts, behind, showcase, code] = await Promise.all([
    sanityFetch(COUNTS_QUERY, [
      'project',
      'album',
      'photo',
      'writing',
      'pressLink'
    ]) as Promise<Record<string, number | null>>,
    sanityFetch(DOORS_QUERY, ['album', 'photo', 'writing', 'pressLink']),
    loadShowcase(),
    layersSource()
  ])

  const { latestTrack, firstArticle, lastArticle } = behind
  const details: Record<string, string | undefined> = {
    development: t.doors.projects,
    music: latestTrack ? t.doors.latestTrack(latestTrack) : undefined,
    photography: t.doors.photos,
    writing: t.doors.writing,
    journalism:
      firstArticle && lastArticle
        ? t.doors.articles(firstArticle.slice(0, 4), lastArticle.slice(0, 4))
        : undefined
  }

  return (
    <Hall
      label={t.areas}
      doors={rooms.map((room) => {
        const count = counts[room.path.en]
        return {
          room: room.path.en,
          href: hrefOf(room, locale),
          name: room.name[locale],
          count: count ? `${count} ${t.counts[room.path.en]}` : undefined,
          detail: details[room.path.en],
          light: room.light,
          lightDeep: room.lightDeep
        }
      })}
      sources={{
        pages: showcase.slice(0, 2).map(({ picture }) => picture.small),
        photo: behind.photo?.asset
          ? sceneImage(behind.photo, PHOTO_WIDTH)
          : undefined,
        story: localize(behind.story, locale)
          ?.value.replace(/\s+/g, ' ')
          .slice(0, STORY_LENGTH),
        headlines: behind.headlines.filter((title) => title !== null),
        code
      }}
    />
  )
}

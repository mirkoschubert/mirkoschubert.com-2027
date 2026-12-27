import { currentLocale } from '@/config/current-locale'
import type { Locale } from '@/config/locales'
import { origins } from '@/config/locales'
import { me, type Thing } from '@/config/structured-data'
import { sanityFetch } from '@/sanity/fetch'
import { imageSource, sceneImage } from '@/sanity/image'
import { localize, type LocalizedValue } from '@/sanity/localize'
import { PHOTOS_QUERY } from '@/sanity/queries'
import type { Print } from '@/scenes/tray-view'
import { describeSettings, shapeOf } from './camera'

export interface Photo {
  id: string
  title: LocalizedValue<string>
  /** Like "2014-12-08" */
  day?: string
  /** Written out, like "8. Dezember 2014" */
  date: string
  year?: string
  settings: string
  src: string
  /** Width divided by height */
  shape: number
  /** The same photo for the scene */
  print: Print
}

/** All photos, the latest first */
export async function loadPhotos() {
  const locale = await currentLocale()
  const dates = new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC'
  })
  const photos = await sanityFetch(PHOTOS_QUERY, ['photo'])

  return photos.flatMap((photo): Photo[] => {
    const { _id, date, image, size } = photo
    const title = localize(photo.title, locale)
    if (!title || !image?.asset) return []
    return [
      {
        id: _id,
        title,
        day: date ?? undefined,
        date: date ? dates.format(new Date(date)) : '',
        year: date?.slice(0, 4),
        settings: describeSettings(photo, locale === 'de'),
        src: imageSource(image),
        shape: shapeOf(size, image.crop),
        print: {
          small: sceneImage(image, 1080),
          large: sceneImage(image, 1920)
        }
      }
    ]
  })
}

export const describePhotos = (photos: Photo[], locale: Locale): Thing[] =>
  photos.map(({ title, day, print }) => ({
    '@type': 'ImageObject',
    name: title.value,
    dateCreated: day,
    contentUrl: origins[locale] + print.large,
    creator: me,
    creditText: 'Mirko Schubert',
    copyrightNotice: 'Mirko Schubert'
  }))

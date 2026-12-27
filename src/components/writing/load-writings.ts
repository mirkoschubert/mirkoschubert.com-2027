import { toPlainText } from 'next-sanity'
import { currentLocale } from '@/config/current-locale'
import { type Locale, origins } from '@/config/locales'
import { hrefOf } from '@/config/pages'
import { roomOf } from '@/config/rooms'
import { me, type Thing } from '@/config/structured-data'
import { sanityFetch } from '@/sanity/fetch'
import { localize } from '@/sanity/localize'
import { WRITINGS_QUERY } from '@/sanity/queries'
import type { WRITINGS_QUERY_RESULT } from '@/sanity/types.generated'
import { texts } from '@/texts'
import { openingOf } from './opening'

export type Category = NonNullable<WRITINGS_QUERY_RESULT[number]['category']>

/** Texts whose beginnings take turns under the lamp, in this order */
const openings = [
  'mitteilung-der-voyager-ii',
  'zukunft',
  'anders',
  'bit-geschichte',
  'die-unendliche-kurzgeschichte'
]

/** All texts, the latest first */
export async function loadWritings() {
  const locale = await currentLocale()
  const writings = await sanityFetch(WRITINGS_QUERY, ['writing'])

  return writings.flatMap((writing) => {
    const { _id, slug, category, date } = writing
    const title = localize(writing.title, locale)
    const body = localize(writing.body, locale)
    if (!title || !body) return []
    const kind: Category = category ?? 'note'
    return [
      {
        /** Also the anchor on the page */
        id: slug ?? _id,
        title,
        body,
        category: kind,
        day: date ?? undefined,
        year: date?.slice(0, 4) ?? '',
        opening: openingOf(toPlainText(body.value), kind === 'poem')
      }
    ]
  })
}

export type Writing = Awaited<ReturnType<typeof loadWritings>>[number]

export function pickOpenings(writings: Writing[]) {
  const picked = openings.flatMap(
    (id) => writings.find((writing) => writing.id === id) ?? []
  )
  return picked.length ? picked : writings.slice(0, 1)
}

export const describeWritings = (
  writings: Writing[],
  locale: Locale
): Thing[] =>
  writings.map(({ id, title, body, category, day }) => ({
    '@type': category === 'flash-fiction' ? 'ShortStory' : 'CreativeWork',
    name: title.value,
    genre: texts[locale].reader.kinds[category][0],
    url: `${origins[locale]}${hrefOf(roomOf('writing'), locale)}#${id}`,
    author: me,
    datePublished: day,
    inLanguage: body.lang ?? locale
  }))

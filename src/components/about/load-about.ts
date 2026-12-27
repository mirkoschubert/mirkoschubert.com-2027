import { currentLocale } from '@/config/current-locale'
import { hrefOf } from '@/config/pages'
import { rooms } from '@/config/rooms'
import { sanityFetch } from '@/sanity/fetch'
import { localize } from '@/sanity/localize'
import { ABOUT_QUERY, TIMELINE_QUERY } from '@/sanity/queries'
import { texts } from '@/texts'
import type { Role } from './Lights'
import { createScale, momentOf, spreadOverYears } from './moments'
import type { TimelineRow } from './Timeline'

/** Everything the about page says about Mirko, from Sanity */
export async function loadAbout() {
  const locale = await currentLocale()
  const t = texts[locale]
  const info = await sanityFetch(ABOUT_QUERY, ['sysInfo'])

  // In the order of the rooms, because the lights of the scene have that order
  const roles = rooms.flatMap((room) => {
    const role = info?.roles?.find((entry) => entry.room === room.path.en)
    const name = localize(role?.name, locale)
    if (!role || !name) return []
    return [
      {
        id: room.path.en,
        room: room.name[locale],
        href: hrefOf(room, locale),
        color: `light-dark(${room.accent.light}, ${room.accent.dark})`,
        name,
        text: localize(role.text, locale),
        goTo: t.lights.goTo(room.name[locale]),
        since: role.since ?? undefined,
        until: role.until ?? undefined,
        skills: (role.skills ?? []).flatMap(({ _key, ...skill }) => {
          const label = localize(skill, locale)
          return label ? [{ id: _key, ...label }] : []
        })
      }
    ]
  })

  return {
    intro: localize(info?.intro, locale),
    bio: localize(info?.longBio, locale),
    roles,
    tools: (info?.stackGroups ?? []).flatMap(({ _key, name, items }) => {
      const label = localize(name, locale)
      return label && items?.length ? [{ id: _key, name: label, items }] : []
    })
  }
}

type LoadedRole = Awaited<ReturnType<typeof loadAbout>>['roles'][number]

/** Only what the lights need goes to the browser */
export const lightsOf = (roles: LoadedRole[]): Role[] =>
  roles.map(({ id, name, text, href, goTo, color }) => ({
    id,
    name,
    text,
    href,
    goTo,
    color
  }))

/** A row for each room with everything in it that has a date */
export async function loadTimeline(roles: LoadedRole[]) {
  const locale = await currentLocale()
  const t = texts[locale].about
  const found = await sanityFetch(TIMELINE_QUERY, [
    'project',
    'album',
    'photo',
    'writing',
    'pressLink'
  ])

  interface Moment {
    id: string
    label: string
    moment: number
  }
  const dated = (
    entries: {
      _id: string
      title: string | Parameters<typeof localize<string>>[0]
      date: string | null
    }[]
  ): Moment[] =>
    entries.flatMap(({ _id, title, date }) => {
      const label =
        typeof title === 'string' ? title : localize(title, locale)?.value
      return label && date ? [{ id: _id, label, moment: momentOf(date) }] : []
    })

  const moments: Record<string, Moment[]> = {
    development: spreadOverYears(
      found.development.flatMap(({ _id, title, year }) => {
        const label = localize(title, locale)?.value
        return label && year ? [{ id: _id, label, year }] : []
      })
    ),
    music: spreadOverYears(
      found.music.flatMap(({ _id, year, tracks }) =>
        (tracks ?? []).flatMap(({ _key, title }) =>
          title && year ? [{ id: _id + _key, label: title, year }] : []
        )
      )
    ),
    photography: dated(found.photography),
    writing: dated(found.writing),
    journalism: dated(found.journalism)
  }

  const withEntries = roles.flatMap((role) => {
    const entries = moments[role.id]
    const [first] = entries ?? []
    return entries && first ? [{ role, entries, first: first.moment }] : []
  })
  const now = new Date().getFullYear() + 1
  const scale = createScale(
    Math.floor(
      Math.min(
        now - 1,
        ...withEntries.map(({ role, first }) => role.since ?? first)
      )
    ),
    now
  )

  const rows = withEntries.map(({ role, entries, first }): TimelineRow => {
    const [one, several] = t.entries[role.id] ?? ['', '']
    const count = `${entries.length} ${entries.length === 1 ? one : several}`
    const { id, room, href, color, since, until } = role
    return {
      id,
      room,
      href,
      color,
      summary:
        since && until
          ? t.between(count, since, until)
          : t.since(count, Math.floor(first)),
      from: scale.place(since ?? first),
      to: scale.place(until ? until + 1 : now),
      entries: entries.map(({ id, label, moment }) => ({
        id,
        label: `${label}, ${Math.floor(moment)}`,
        place: scale.place(moment)
      }))
    }
  })
  return { rows, years: scale.labels }
}

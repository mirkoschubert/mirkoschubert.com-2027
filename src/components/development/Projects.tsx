import { currentLocale } from '@/config/current-locale'
import { sanityFetch } from '@/sanity/fetch'
import { imageSource } from '@/sanity/image'
import { localize } from '@/sanity/localize'
import { PROJECTS_QUERY } from '@/sanity/queries'
import type { PROJECTS_QUERY_RESULT } from '@/sanity/types.generated'
import { texts } from '@/texts'
import {
  type ProjectFilter,
  type ProjectItem,
  ProjectList
} from './ProjectList'

type Project = PROJECTS_QUERY_RESULT[number]

const filterIds: ProjectFilter[] = ['all', 'client', 'personal', 'openSource']

/** Loads the projects and prepares them for the list in the browser. */
export async function Projects() {
  const locale = await currentLocale()
  const t = texts[locale].projects
  const projects = await sanityFetch(PROJECTS_QUERY, ['project'])

  const linkLabel = (url: string) => {
    const { hostname } = new URL(url)
    if (hostname.endsWith('archive.org')) return t.openArchive
    if (hostname.endsWith('github.com')) return t.openGitHub
    if (hostname.endsWith('npmjs.com')) return t.openNpm
    return t.openWebsite
  }

  const kindOf = ({ type, openSource }: Project) => {
    if (type === 'client') return t.client
    return openSource ? t.personalOpenSource : t.personal
  }

  const items = projects.flatMap((project): ProjectItem[] => {
    const name = localize(project.title, locale)
    if (!name) return []

    const { _id, type, openSource, year, summary, stack, links, cover } =
      project
    return [
      {
        id: _id,
        name,
        kind: kindOf(project),
        filters: [
          type === 'client' ? 'client' : 'personal',
          ...(openSource ? (['openSource'] as const) : [])
        ],
        year: year ?? undefined,
        summary: localize(summary, locale),
        stack: stack?.join(', ') ?? '',
        links: (links ?? []).flatMap(({ url }) =>
          url ? [{ href: url, label: linkLabel(url) }] : []
        ),
        cover: cover?.asset ? imageSource(cover) : undefined
      }
    ]
  })

  const firstYear = Math.min(...items.flatMap(({ year }) => year ?? []))

  return (
    <ProjectList
      heading={t.heading(firstYear)}
      filterLabel={t.filter}
      filters={filterIds.map((id) => ({ id, label: t.filters[id] }))}
      projects={items}
    />
  )
}

import { cache } from 'react'
import { currentLocale } from '@/config/current-locale'
import { me, type Thing } from '@/config/structured-data'
import { sanityFetch } from '@/sanity/fetch'
import { imageSource, sceneImage } from '@/sanity/image'
import { localize } from '@/sanity/localize'
import { PROJECTS_QUERY } from '@/sanity/queries'
import type { PROJECTS_QUERY_RESULT } from '@/sanity/types.generated'
import { texts } from '@/texts'
import type { ProjectItem } from './ProjectList'
import type { ShowcaseItem } from './Showcase'

type Project = PROJECTS_QUERY_RESULT[number]

/** Projects that are taken apart at the top of the page, in this order */
const showcased = [
  'Civitas Gaya',
  'progs.de',
  'ieafuelcell.com',
  'musikuss-records.com',
  'microsensorcorp.de',
  'lase.de'
]

/** All projects, prepared for the list in the browser */
export async function loadProjects() {
  const locale = await currentLocale()
  const t = texts[locale].projects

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

  return (await fetchProjects()).flatMap((project): ProjectItem[] => {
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
}

export const describeProjects = (projects: ProjectItem[]): Thing[] =>
  projects.map(({ name, summary, year, stack, links, filters }) => ({
    '@type': 'CreativeWork',
    name: name.value,
    description: summary?.value,
    dateCreated: year ? String(year) : undefined,
    keywords: stack || undefined,
    url: links[0]?.href,
    // Others took part in work for clients
    [filters.includes('client') ? 'contributor' : 'creator']: me
  }))

/** The projects for the scene, with their pictures */
export async function loadShowcase() {
  const locale = await currentLocale()
  const projects = await fetchProjects()

  return showcased.flatMap((title): ShowcaseItem[] => {
    const project = projects.find((entry) => entry.title?.de === title)
    const name = localize(project?.title, locale)
    if (!project?.cover?.asset || !name) return []
    return [
      {
        name,
        summary: localize(project.summary, locale),
        picture: {
          small: sceneImage(project.cover, 1080),
          large: sceneImage(project.cover, 1920)
        }
      }
    ]
  })
}

const fetchProjects = cache(() => sanityFetch(PROJECTS_QUERY, ['project']))

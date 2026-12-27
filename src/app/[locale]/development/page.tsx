import {
  describeProjects,
  loadProjects,
  loadShowcase
} from '@/components/development/load-projects'
import { ProjectList } from '@/components/development/ProjectList'
import { Showcase } from '@/components/development/Showcase'
import showcaseStyles from '@/components/development/Showcase.module.css'
import { Footer } from '@/components/frame/Footer'
import { Frame } from '@/components/frame/Frame'
import { Header } from '@/components/frame/Header'
import { currentLocale } from '@/config/current-locale'
import { pageMetadata } from '@/config/metadata'
import { roomOf } from '@/config/rooms'
import { layersSource } from '@/scenes/source-code'
import { texts } from '@/texts'

const room = roomOf('development')
const filters = ['all', 'client', 'personal', 'openSource'] as const

export const generateMetadata = () => pageMetadata(room)

export default async function DevelopmentPage() {
  const locale = await currentLocale()
  const t = texts[locale]
  const [projects, showcase, code] = await Promise.all([
    loadProjects(),
    loadShowcase(),
    layersSource()
  ])
  const firstYear = Math.min(...projects.flatMap(({ year }) => year ?? []))

  return (
    <Frame page={room} content={describeProjects(projects)}>
      <Header page={room} />
      <main id="content" tabIndex={-1}>
        <Showcase projects={showcase} code={code} texts={t.showcase}>
          <h1>{room.name[locale]}</h1>
          <p className={showcaseStyles.intro}>{room.intro?.[locale]}</p>
        </Showcase>
        <ProjectList
          heading={t.projects.heading(firstYear)}
          filterLabel={t.projects.filter}
          filters={filters.map((id) => ({ id, label: t.projects.filters[id] }))}
          projects={projects}
        />
      </main>
      <Footer page={room} />
    </Frame>
  )
}

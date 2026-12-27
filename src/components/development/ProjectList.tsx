'use client'

import Image from 'next/image'
import { useState } from 'react'
import { ExternalLink } from '@/components/text/ExternalLink'
import type { LocalizedValue } from '@/sanity/localize'
import styles from './ProjectList.module.css'

export type ProjectFilter = 'all' | 'client' | 'personal' | 'openSource'

export interface ProjectItem {
  id: string
  name: LocalizedValue<string>
  kind: string
  /** Filters this project shows up in, apart from "all" */
  filters: ProjectFilter[]
  year?: number
  summary?: LocalizedValue<string>
  stack: string
  links: { href: string; label: string }[]
  cover?: string
}

interface Props {
  heading: string
  filterLabel: string
  filters: { id: ProjectFilter; label: string }[]
  projects: ProjectItem[]
}

/** All projects as rows. At most one is open, the first one to begin with. */
export function ProjectList({
  heading,
  filterLabel,
  filters,
  projects
}: Props) {
  const [filter, setFilter] = useState<ProjectFilter>('all')
  const [open, setOpen] = useState(projects[0]?.id)

  const matches = (id: ProjectFilter) =>
    projects.filter((project) => id === 'all' || project.filters.includes(id))

  return (
    <section className={styles.section} aria-labelledby="projects">
      <div className={styles.head}>
        <h2 id="projects">{heading}</h2>
        <div className={styles.filters} role="group" aria-label={filterLabel}>
          {filters.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => {
                setFilter(id)
                setOpen(undefined)
              }}
            >
              {label} {matches(id).length}
            </button>
          ))}
        </div>
      </div>
      <ul>
        {matches(filter).map((project) => (
          <ProjectRow
            key={project.id}
            project={project}
            open={open === project.id}
            onToggle={() =>
              setOpen(open === project.id ? undefined : project.id)
            }
          />
        ))}
      </ul>
    </section>
  )
}

function ProjectRow({
  project,
  open,
  onToggle
}: {
  project: ProjectItem
  open: boolean
  onToggle: () => void
}) {
  // Covers load when a row is first pointed at or opened, not all at once
  const [touched, setTouched] = useState(open)
  const { id, name, kind, year, summary, stack, links, cover } = project
  const touch = () => setTouched(true)

  return (
    <li
      className={`${styles.row} ${open ? styles.open : ''}`}
      onPointerEnter={touch}
      onFocus={touch}
    >
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`project-${id}`}
          onClick={onToggle}
        >
          <span className={styles.name} lang={name.lang}>
            {name.value}
          </span>
          <span className={styles.kind}>{kind}</span>
          <span className={styles.year}>{year}</span>
        </button>
      </h3>
      <div
        id={`project-${id}`}
        className={`${styles.reveal} ${cover ? styles.withCover : ''}`}
      >
        <div>
          {cover && (
            <div className={styles.cover}>
              {touched && (
                <Image
                  src={cover}
                  alt=""
                  fill
                  sizes="(max-width: 860px) 100vw, 60vw"
                />
              )}
            </div>
          )}
          <div className={styles.text}>
            {summary && <p lang={summary.lang}>{summary.value}</p>}
            {stack && (
              <p className={styles.stack} lang="en">
                {stack}
              </p>
            )}
            {links.map(({ href, label }) => (
              <ExternalLink key={href} href={href}>
                {label}
              </ExternalLink>
            ))}
          </div>
        </div>
      </div>
    </li>
  )
}

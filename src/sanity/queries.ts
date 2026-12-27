import { defineQuery } from 'next-sanity'

// Run "pnpm typegen" after every change in here or in the schemas.

export const COUNTS_QUERY = defineQuery(`{
  "development": count(*[_type == "project"]),
  "music": count(*[_type == "album"].tracks[]),
  "photography": count(*[_type == "photo"]),
  "writing": count(*[_type == "writing"]),
  "journalism": count(*[_type == "pressLink"])
}`)

export const PROJECTS_QUERY =
  defineQuery(`*[_type == "project"] | order(year desc, _createdAt desc) {
  _id,
  title,
  summary,
  type,
  openSource,
  year,
  stack,
  links[]{ label, url },
  cover{ asset, crop, hotspot }
}`)

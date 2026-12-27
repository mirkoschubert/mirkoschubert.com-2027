import { defineQuery } from 'next-sanity'

// Run "pnpm typegen" after every change in here or in the schemas.

export const COUNTS_QUERY = defineQuery(`{
  "development": count(*[_type == "project"]),
  "music": count(*[_type == "album"].tracks[]),
  "photography": count(*[_type == "photo"]),
  "writing": count(*[_type == "writing"]),
  "journalism": count(*[_type == "pressLink"])
}`)

/** What can be seen behind the doors of the start page */
export const DOORS_QUERY = defineQuery(`{
  "latestTrack": *[_type == "album" && defined(year)] | order(year desc)[0].tracks[-1].title,
  "photo": *[_type == "photo" && defined(image.asset)] | order(date desc)[0].image{ asset, crop, hotspot },
  "story": *[_type == "writing" && _id == "writing-mitteilung-voyager-ii"][0]{
    "de": pt::text(body.de),
    "en": pt::text(body.en)
  },
  "headlines": *[_type == "pressLink" && defined(title)] | order(date desc)[0...14].title,
  "firstArticle": *[_type == "pressLink" && defined(date)] | order(date asc)[0].date,
  "lastArticle": *[_type == "pressLink" && defined(date)] | order(date desc)[0].date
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

export const ALBUMS_QUERY =
  defineQuery(`*[_type == "album"] | order(year desc, _createdAt desc) {
  _id,
  title,
  type,
  year,
  description,
  spotifyUrl,
  appleMusicUrl,
  youtubeMusicUrl,
  cover{ asset, crop, hotspot },
  "tracks": tracks[defined(audioFile.asset)]{
    _key,
    title,
    "file": audioFile.asset->sha1hash
  }
}`)

export const PHOTOS_QUERY =
  defineQuery(`*[_type == "photo" && defined(image.asset)] | order(date desc, _createdAt desc) {
  _id,
  title,
  date,
  lens,
  aperture,
  shutter,
  iso,
  image{ asset, crop, hotspot },
  "size": image.asset->metadata.dimensions{ width, height }
}`)

export const WRITINGS_QUERY =
  defineQuery(`*[_type == "writing"] | order(date desc, title.de asc) {
  _id,
  title,
  "slug": slug.current,
  category,
  date,
  body
}`)

export const PUBLICATIONS_QUERY =
  defineQuery(`*[_type == "publication" && defined(name)] | order(period.from asc, period.to asc, lower(name) asc) {
  _id,
  name,
  description,
  period,
  "articles": *[_type == "pressLink" && publication._ref == ^._id && defined(title) && defined(url)] | order(date desc, title asc) {
    _id,
    title,
    url,
    date
  }
}`)

export const ABOUT_QUERY =
  defineQuery(`*[_type == "sysInfo" && _id == "sysinfo-main"][0]{
  intro,
  longBio,
  roles[]{ _key, room, name, text, skills[]{ _key, de, en }, since, until },
  stackGroups[]{ _key, name, items }
}`)

/** Everything that has a date, by room */
export const TIMELINE_QUERY = defineQuery(`{
  "development": *[_type == "project" && defined(year)] | order(year asc, _createdAt asc) {
    _id, title, year
  },
  "music": *[_type == "album" && defined(year)] | order(year asc, _createdAt asc) {
    _id, year, "tracks": tracks[]{ _key, title }
  },
  "photography": *[_type == "photo" && defined(date)] | order(date asc) {
    _id, title, date
  },
  "writing": *[_type == "writing" && defined(date)] | order(date asc) {
    _id, title, date
  },
  "journalism": *[_type == "pressLink" && defined(date)] | order(date asc) {
    _id, title, date
  }
}`)

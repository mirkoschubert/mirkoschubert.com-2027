import { currentLocale } from '@/config/current-locale'
import { me, type Thing } from '@/config/structured-data'
import { sanityFetch } from '@/sanity/fetch'
import { imageSource } from '@/sanity/image'
import { localize } from '@/sanity/localize'
import { ALBUMS_QUERY } from '@/sanity/queries'
import type { AlbumColors } from '@/scenes/piano-view'
import { texts } from '@/texts'
import { colorsOf } from './album-colors'
import trackData from './track-data.json'

export interface Track {
  id: string
  title: string
  /** Album and year */
  from: string
  url: string
  /** Address of the keystrokes. Missing until "pnpm tracks" has run. */
  notes?: string
  seconds?: number
  waveform?: string
  colors: AlbumColors
}

const facts: Record<string, { seconds: number; waveform: string } | undefined> =
  trackData

/** All albums with their tracks, the latest first */
export async function loadAlbums() {
  const locale = await currentLocale()
  const t = texts[locale].albums
  const albums = await sanityFetch(ALBUMS_QUERY, ['album'])

  return albums.flatMap((album) => {
    const { _id, title, type, year, description, cover } = album
    if (!title) return []
    const colors = colorsOf(title)
    const released = String(year ?? '')

    return [
      {
        id: _id,
        title,
        type,
        year: released,
        colors,
        /** Like "Album, 2012." */
        kind: [type && t.types[type], released].filter(Boolean).join(', '),
        description: localize(description, locale),
        cover: cover?.asset ? imageSource(cover, 1500) : undefined,
        links: [
          { label: 'Spotify', href: album.spotifyUrl },
          { label: 'Apple Music', href: album.appleMusicUrl },
          { label: 'YouTube Music', href: album.youtubeMusicUrl }
        ].flatMap(({ label, href }) => (href ? [{ label, href }] : [])),
        tracks: (album.tracks ?? []).flatMap((track): Track[] => {
          if (!track.title || !track.file) return []
          const known = facts[track.file]
          return [
            {
              id: track._key,
              title: track.title,
              from: track.title === title ? released : t.from(title, released),
              url: `/api/audio/${track.file}.mp3`,
              notes: known && `/notes/${track.file}.txt`,
              ...known,
              colors
            }
          ]
        })
      }
    ]
  })
}

const releaseTypes = {
  single: 'SingleRelease',
  ep: 'EPRelease',
  album: 'AlbumRelease'
}

export const describeAlbums = (
  albums: Awaited<ReturnType<typeof loadAlbums>>
): Thing[] =>
  albums.map(({ title, type, year, description, links, tracks }) => ({
    '@type': 'MusicAlbum',
    name: title,
    byArtist: me,
    datePublished: year || undefined,
    albumReleaseType: type
      ? `https://schema.org/${releaseTypes[type]}`
      : undefined,
    description: description?.value,
    sameAs: links.map(({ href }) => href),
    numTracks: tracks.length,
    track: tracks.map(({ title, seconds }) => ({
      '@type': 'MusicRecording',
      name: title,
      byArtist: me,
      duration: seconds ? `PT${Math.round(seconds)}S` : undefined
    }))
  }))

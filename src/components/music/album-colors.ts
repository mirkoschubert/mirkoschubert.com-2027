import type { AlbumColors } from '@/scenes/piano-view'

/** Colours of the covers, chosen by eye. Linear light, as the scene needs it. */
const colors: Record<string, AlbumColors> = {
  Frühlingsgefühle: { a: [1, 0.36, 0.08], b: [0.06, 0.62, 0.5] },
  'Silenced World': { a: [1, 0.7, 0.38], b: [0.2, 0.42, 0.52] },
  'Electronic Journey': { a: [1, 0.2, 0.3], b: [0.06, 0.58, 0.62] },
  Daydream: { a: [1, 0.42, 0.12], b: [0.16, 0.6, 0.4] },
  'Tage wie diese': { a: [1, 0.8, 0.46], b: [0.34, 0.4, 0.44] }
}

/** Light of the room, for an album that has not been given its own yet */
const fallback: AlbumColors = { a: [1, 0.36, 0.08], b: [0.06, 0.62, 0.5] }

export const colorsOf = (title: string) => colors[title] ?? fallback

const toCss = (color: number[]) =>
  `rgb(${color.map((v) => Math.round(255 * v ** (1 / 1.7))).join(' ')})`

/** The same two colours for glows and waveforms */
export const cssColors = ({ a, b }: AlbumColors) => ({
  '--light-a': toCss(a),
  '--light-b': toCss(b)
})

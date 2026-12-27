/** Seconds as minutes and seconds, like 3:32 */
export function formatTime(seconds: number) {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** Thinnest part of a waveform, in percent of its height */
const THINNEST = 1.5
const TALLEST = 48

/**
 * Outline of a waveform for clip-path. Every character is the loudness of one
 * stretch of the track, from 0 to z.
 */
export function waveformShape(waveform: string) {
  const heights = Array.from(waveform, (char) =>
    Math.max(THINNEST, (parseInt(char, 36) / 35) * TALLEST)
  )
  const outline = (side: 1 | -1) =>
    heights.map((height, i) => {
      const x = (i / (heights.length - 1)) * 100
      return `${+x.toFixed(1)}% ${+(50 + side * height).toFixed(1)}%`
    })
  return `polygon(${[...outline(-1), ...outline(1).reverse()].join()})`
}

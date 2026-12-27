'use client'

import { formatTime, waveformShape } from './format'
import type { Track } from './load-albums'
import { PlayIcon } from './PlayIcon'
import { usePlayer } from './PlayerProvider'
import styles from './Albums.module.css'

/** One row of a track list */
export function TrackButton({
  track,
  longest
}: {
  track: Track
  /** Seconds of the longest track, which fills the whole width */
  longest: number
}) {
  const { track: current, playing, toggle } = usePlayer()
  const chosen = current.id === track.id
  const active = chosen && playing
  const { title, seconds, waveform } = track

  return (
    <button
      type="button"
      className={`${styles.track} ${chosen ? styles.chosen : ''}`}
      aria-pressed={active}
      onClick={() => toggle(track)}
    >
      <PlayIcon playing={active} />
      <span className={styles.name}>{title}</span>
      <span className={styles.wave}>
        {seconds && waveform && (
          <span
            style={{
              width: `${((seconds / longest) * 100).toFixed(1)}%`,
              clipPath: waveformShape(waveform)
            }}
          />
        )}
      </span>
      <span className={styles.time}>{seconds && formatTime(seconds)}</span>
    </button>
  )
}

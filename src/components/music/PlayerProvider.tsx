'use client'

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { createPlayer, type Player } from '@/scenes/player'
import type { Track } from './load-albums'

interface PlayerContext {
  track: Track
  playing: boolean
  /** Whether anything has been played yet */
  started: boolean
  failed: boolean
  player: Player
  /** Plays a track, or pauses it if it is already playing */
  toggle(track: Track): void
  /** Chooses the next track. It only plays if the one before did. */
  next(): void
}

const Context = createContext<PlayerContext | undefined>(undefined)

export function usePlayer() {
  const context = useContext(Context)
  if (!context) throw new Error('usePlayer needs a PlayerProvider around it')
  return context
}

/**
 * Keeps the one player that the piano and the track lists share. How much has
 * been played is set as --played, so that rows need not render for it.
 */
export function PlayerProvider({
  tracks,
  children
}: {
  /** In the order they play, at least one */
  tracks: Track[]
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const [player] = useState(createPlayer)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)
  const track = tracks[index]

  const start = useCallback(
    (wanted: number) => {
      const track = tracks[wanted]
      if (!track) return
      setIndex(wanted)
      setPlaying(true)
      setStarted(true)
      setFailed(false)
      player.play(track.url)
    },
    [player, tracks]
  )

  useEffect(
    () =>
      player.listen({
        onTime(seconds) {
          const share = Math.min(1, seconds / (track?.seconds ?? Infinity))
          root.current?.style.setProperty(
            '--played',
            `${(share * 100).toFixed(2)}%`
          )
        },
        // Nothing ever starts on its own, not even the next track
        onEnd: () => setPlaying(false),
        onError(error) {
          console.warn('The track does not play:', error)
          setPlaying(false)
          setFailed(true)
        }
      }),
    [player, track]
  )

  useEffect(() => () => player.dispose(), [player])

  const value = useMemo<PlayerContext | undefined>(
    () =>
      track && {
        track,
        playing,
        started,
        failed,
        player,
        toggle(wanted) {
          if (playing && wanted.id === track.id) {
            player.pause()
            setPlaying(false)
          } else start(tracks.findIndex(({ id }) => id === wanted.id))
        },
        next() {
          const following = (index + 1) % tracks.length
          if (playing) return start(following)
          player.clear()
          setIndex(following)
          setStarted(false)
          setFailed(false)
        }
      },
    [failed, index, player, playing, start, started, track, tracks]
  )

  return (
    <Context value={value}>
      <div ref={root}>{children}</div>
    </Context>
  )
}

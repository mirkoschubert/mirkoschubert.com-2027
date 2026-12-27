import { watchLight } from './light'
import type { Note } from './notes'
import { createPiano, pianoShaders } from './piano'
import type { Player } from './player'
import { configure, createProgress, fontFamily, loadFonts } from './scene'
import { createStage } from './stage'

/** Every pixel follows several rays, more of them cost too much */
const MAX_RATIO = 1.4
/** Frames gather for a while after the last movement, until the shadows are smooth */
const REST_AFTER = 240
/** Keys need a moment to go down */
const AHEAD = 0.03
/** Window widths the cameras are set up for. In narrower ones they zoom out, or the title is cut off. */
const TUNED_WIDTH = 1440
const TUNED_WIDTH_PHONE = 390
/** Milliseconds: a finger that starts to scroll by then does not play */
const TOUCH_DELAY = 80

export interface AlbumColors {
  /** Two lights in the colours of the cover, linear */
  a: [number, number, number]
  b: [number, number, number]
}

interface Options {
  canvas: HTMLCanvasElement
  /** Set in brass into the fallboard */
  title: string
  colors: AlbumColors
  player: Player
  onProgress(share: number): void
  onLost(): void
  /** Stops the start if the page is gone before it is done */
  signal: AbortSignal
}

export type PianoView = Awaited<ReturnType<typeof openPiano>>

/** Strong enough to be recognized, bright enough to leave white keys white */
const stageLight = (color: number[]) => color.map((v) => 0.3 + 0.7 * v)

/** Runs the head of "Music": a piano that plays along and can be played. */
export async function openPiano({
  canvas,
  title,
  colors,
  player,
  onProgress,
  onLost,
  signal
}: Options) {
  const stage = createStage(canvas, MAX_RATIO)
  const family = fontFamily('--font-roboto-flex')
  const font = (size: number) => `condensed 600 ${size}px ${family}`

  try {
    // Post processing and font come on top
    const done = createProgress(pianoShaders.length + 2, onProgress)
    await Promise.all([
      loadFonts(font(80)).finally(done),
      stage.gfx.warmUp(pianoShaders, done)
    ])
    signal.throwIfAborted()

    const scene = createPiano(stage.gfx)
    const { state } = scene
    let notes: Note[] = []
    let finger: number | undefined
    let pressed = false
    let touched:
      { key: number; timer: ReturnType<typeof setTimeout> } | undefined
    let phone: boolean | undefined
    let rest = 0

    /** With reduced motion every change is there at once */
    const settle = () => {
      rest = 0
      if (stage.still) {
        state.day = state.dayGoal
        state.colorA = [...state.colorAGoal]
        state.colorB = [...state.colorBGoal]
      }
      stage.wake()
    }

    const setColors = ({ a, b }: AlbumColors) => {
      state.colorAGoal = stageLight(a)
      state.colorBGoal = stageLight(b)
      settle()
    }

    setColors(colors)
    state.colorA = [...state.colorAGoal]
    state.colorB = [...state.colorBGoal]

    let started = false
    const stopLight = watchLight((day) => {
      state.dayGoal = day
      if (!started) state.day = day
      settle()
    })

    const strike = (key?: number) => {
      if (key === finger) return
      finger = key
      if (key !== undefined) player.strike(key)
      stage.wake()
    }

    const release = () => {
      clearTimeout(touched?.timer)
      touched = undefined
      pressed = false
      finger = undefined
      rest = 0
      stage.wake()
    }

    stage.start({
      size(width, height) {
        if (phone !== stage.phone) {
          phone = stage.phone
          configure(
            state,
            phone
              ? {
                  eye: [13.4, 8.6, 15.5],
                  lookAt: [18.4, 2.9, -5.4],
                  field: [13.9, 1.2, 9.6, 4.7],
                  target: [0.5, 0.425],
                  top: 0
                }
              : {
                  eye: [10.2, 7.4, 14.2],
                  lookAt: [23.4, 2.35, -5.4],
                  field: [13.6, 1.25, 14.6, 7.1],
                  target: [0.5, 0.478],
                  top: 0.3
                }
          )
          scene.setTitle(title, font)
        }
        state.focal = phone
          ? 1.12 * Math.min(1, width / TUNED_WIDTH_PHONE)
          : 1.6 * Math.min(1, width / TUNED_WIDTH)
        scene.size(width, height)
        rest = 0
      },
      step(seconds, still) {
        started = true
        scene.releaseAll()
        if (player.playing) {
          rest = 0
          const now = player.time
          for (const { start, end, key } of notes) {
            if (start > now + AHEAD) break
            if (end > now) scene.press(key)
          }
        }
        // The light only pulses for those who like movement
        state.pulseGoal = still ? 0 : player.beat()
        if (finger !== undefined) scene.press(finger)
        scene.step(seconds)
        return ++rest < REST_AFTER
      },
      draw: () => scene.draw(),
      unfinished: () => player.playing || !scene.settled,
      lost: onLost
    })

    return {
      setColors,

      setNotes(value: Note[]) {
        notes = value
      },

      /** Playing moves the keys without anybody touching the page */
      wake: stage.wake,

      pointerMove(event: PointerEvent) {
        const [x, y] = stage.locate(event)
        if (event.pointerType === 'mouse' && !stage.still) {
          state.pointerGoal = [
            (x / stage.width - 0.5) * 0.5,
            (y / stage.height - 0.5) * 0.5
          ]
        }
        const key = scene.keyAt(x, y)
        canvas.style.cursor = key === undefined ? '' : 'pointer'
        if (pressed && !touched) strike(key)
        rest = 0
        stage.wake()
      },

      pointerDown(event: PointerEvent) {
        if (event.button) return
        const key = scene.keyAt(...stage.locate(event))
        if (key === undefined) return
        pressed = true
        if (event.pointerType === 'mouse') return strike(key)
        const timer = setTimeout(() => {
          touched = undefined
          strike(key)
        }, TOUCH_DELAY)
        touched = { key, timer }
      },

      pointerUp() {
        // A short tap ends before the delay does
        if (touched) strike(touched.key)
        player.unlock()
        release()
      },

      /** Also when a touch turns into scrolling */
      pointerLeave() {
        state.pointerGoal = [0, 0]
        release()
      },

      dispose() {
        clearTimeout(touched?.timer)
        stopLight()
        stage.dispose()
      }
    }
  } catch (error) {
    stage.dispose()
    throw error
  }
}

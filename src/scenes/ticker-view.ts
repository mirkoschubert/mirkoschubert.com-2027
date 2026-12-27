import { watchLight } from './light'
import { configure, createProgress, fontFamily, loadFonts } from './scene'
import { createStage } from './stage'
import { createTicker, tickerShaders, type TickerRow } from './ticker'

const SEPARATOR = '   +++   '
/** Keeps the title from coming around the corner a second time */
const EMPTY = ' '.repeat(260)

/** Bottom, height, diodes, speed, brightness */
type Place = readonly [number, number, number, number, number]

/** The title has a wall of its own, the headlines run above and below it */
const large: { title: Place; headlines: Place[] } = {
  title: [1.02, 0.66, 32, 0, 1.05],
  headlines: [
    [0.56, 0.26, 18, 26, 0.72],
    [1.92, 0.27, 18, -24, 0.66],
    [2.4, 0.22, 16, 22, 0.55],
    [0.22, 0.18, 14, -18, 0.5]
  ]
}
const small: typeof large = {
  title: [1.12, 0.42, 32, 0, 1.05],
  headlines: [
    [0.72, 0.24, 18, 26, 0.72],
    [1.8, 0.26, 18, -24, 0.66],
    [0.36, 0.18, 14, -18, 0.5]
  ]
}

interface Options {
  canvas: HTMLCanvasElement
  title: string
  /** Headlines of each client, those with the most first */
  headlines: string[][]
  onProgress(share: number): void
  onLost(): void
  /** Stops the start if the page is gone before it is done */
  signal: AbortSignal
}

export type TickerView = Awaited<ReturnType<typeof openTicker>>

/** Runs the head of "Journalism": headlines around the corner of a building at night. */
export async function openTicker({
  canvas,
  title,
  headlines,
  onProgress,
  onLost,
  signal
}: Options) {
  const stage = createStage(canvas)
  const family = fontFamily('--font-roboto-flex')

  try {
    // Post processing and fonts come on top
    const done = createProgress(tickerShaders.length + 2, onProgress)
    await Promise.all([
      loadFonts(`condensed 640 24px ${family}`).finally(done),
      stage.gfx.warmUp(tickerShaders, done)
    ])
    signal.throwIfAborted()

    const scene = createTicker(stage.gfx)
    const { state } = scene
    let started = false
    let stopped = false
    let builtFor: boolean | undefined

    /** Rows only change between phone and desktop, a new width keeps them running */
    function build() {
      if (builtFor === stage.phone) return
      builtFor = stage.phone
      const { title: wall, headlines: places } = stage.phone ? small : large
      scene.setRows(
        [
          rowAt(wall, title + EMPTY, true),
          ...share(headlines, places.length).flatMap((texts, i) => {
            const place = places[i]
            if (!place || !texts.length) return []
            return rowAt(place, texts.map((text) => text + SEPARATOR).join(''))
          })
        ],
        family
      )
    }

    const stopLight = watchLight((day) => {
      state.dayGoal = day
      if (!started || stage.still) state.day = day
      stage.wake()
    })

    stage.start({
      size(width, height) {
        const { phone } = stage
        scene.size(width, height)
        configure(state, {
          camera: phone
            ? // Small phones look from further away, so that the title fits
              [0, 0.5, 4.6 * Math.max(1, 380 / width), 1.16]
            : [0, 0.52, 4.1, 1.16],
          target: [0.5, phone ? 0.62 : 0.67],
          bend: phone ? [0.62, 0.62] : [0.72, 0.72],
          bottom: phone ? 0.8 : 0.84
        })
        build()
      },
      step(seconds, still) {
        started = true
        scene.step(still ? 0 : seconds)
        return true
      },
      draw: () => scene.draw(),
      lost: onLost
    })

    return {
      /** The row under the mouse stands still, so that it can be read */
      pointerMove(event: PointerEvent) {
        if (event.pointerType !== 'mouse') return
        const [x, y] = stage.locate(event)
        state.pointerGoal = x / stage.width - 0.5
        if (!stopped) state.held = scene.rowAt(x, y)
      },

      pointerLeave() {
        if (!stopped) state.held = undefined
      },

      setStopped(value: boolean) {
        stopped = value
        state.held = value ? 'all' : undefined
        stage.wake()
      },

      dispose() {
        stopLight()
        stage.dispose()
      }
    }
  } catch (error) {
    stage.dispose()
    throw error
  }
}

function rowAt(
  [bottom, height, diodes, speed, brightness]: Place,
  text: string,
  centered = false
): TickerRow {
  return { text, bottom, height, diodes, speed, brightness, centered }
}

/** One row for each client, the last one is for everybody else */
function share(headlines: string[][], count: number) {
  return [...headlines.slice(0, count - 1), headlines.slice(count - 1).flat()]
}

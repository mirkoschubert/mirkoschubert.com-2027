import { watchLight } from './light'
import { createLights, lightsShaders } from './lights'
import {
  configure,
  createProgress,
  fontFamily,
  loadFonts,
  loadImage
} from './scene'
import { createStage } from './stage'

/** Seconds until the first light goes on, and between two of them */
const FIRST_LIGHT = 0.35
const NEXT_LIGHT = 0.45

interface Options {
  canvas: HTMLCanvasElement
  title: string
  /** Cut out figure with a transparent background */
  figure: string
  /** Rooms, each of them gets a light */
  count: number
  onProgress(share: number): void
  onLost(): void
  /** Stops the start if the page is gone before it is done */
  signal: AbortSignal
}

export type LightsView = Awaited<ReturnType<typeof openLights>>

/** Runs the head of "About me": one figure, thrown onto the wall by a light for each room. */
export async function openLights({
  canvas,
  title,
  figure,
  count,
  onProgress,
  onLost,
  signal
}: Options) {
  const stage = createStage(canvas)
  const family = fontFamily('--font-roboto-flex')
  const font = (size: number) => `condensed 600 ${size}px ${family}`

  try {
    // Post processing, fonts and the figure come on top
    const done = createProgress(lightsShaders.length + 3, onProgress)
    const [image] = await Promise.all([
      // Its colours must not be mixed with the transparent edge
      loadImage(figure, { premultiplyAlpha: 'none' }).finally(done),
      loadFonts(font(80)).finally(done),
      stage.gfx.warmUp(lightsShaders, done)
    ])
    signal.throwIfAborted()

    const scene = createLights(stage.gfx)
    const { state } = scene
    state.count = count
    scene.setFigure(image)
    image.close()

    let time = 0
    let started = false
    let only: number | undefined
    let titleFor = ''

    const stopLight = watchLight((day) => {
      state.dayGoal = day
      if (!started || stage.still) {
        state.day = day
        scene.refresh()
      }
      stage.wake()
    })

    stage.start({
      // Sizes and places are the same as in Lights.module.css, where title and
      // figure stand while loading
      size(width, height) {
        const { phone } = stage
        const large = Math.min(width * 0.36, 520)
        configure(state, {
          title: phone
            ? [20, 122, Math.min(320, width - 40), 96]
            : [
                Math.max(20, Math.min(64, width * 0.0335)),
                112,
                large,
                large * 0.86
              ],
          figure: phone
            ? [width * 0.53, height * 1.035, Math.min(width * 1.12, 480)]
            : [width * 0.735, height * 1.045, Math.min(width * 0.575, 830)],
          bottom: phone ? 0.86 : 0.84
        })
        scene.size(width, height)
        const area = state.title.join()
        if (titleFor === area) return
        titleFor = area
        scene.setTitle(phone ? [title] : title.split(' '), font)
      },
      step(seconds, still) {
        started = true
        time += seconds
        state.onGoal = state.onGoal.map((_, i) => {
          const waiting = !still && time <= FIRST_LIGHT + i * NEXT_LIGHT
          return !waiting && (only === undefined || only === i) ? 1 : 0
        })
        // Nothing glides with reduced motion, the lights are simply on
        scene.step(still ? 10 : seconds)
        const allOn = time > FIRST_LIGHT + count * NEXT_LIGHT + 1
        return !allOn || !scene.settled
      },
      draw: () => scene.draw(),
      unfinished: () => !scene.settled,
      lost: onLost
    })

    return {
      /** Leaves one light on, or all of them */
      setOnly(index: number | undefined) {
        only = index
        if (stage.still) scene.refresh()
        stage.wake()
      },

      /** The lights and the head move a little with the mouse */
      pointerMove(event: PointerEvent) {
        if (stage.phone || stage.still || event.pointerType !== 'mouse') return
        const [x, y] = stage.locate(event)
        state.pointerGoal = [
          (x / stage.width - 0.5) * 1.1,
          (y / stage.height - 0.5) * 0.8
        ]
      },

      pointerLeave() {
        state.pointerGoal = [0, 0]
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

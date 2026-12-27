import { watchLight } from './light'
import {
  createProgress,
  createSketch,
  fontFamily,
  loadFonts,
  loadImage
} from './scene'
import { createStage } from './stage'
import { createTray, trayShaders } from './tray'

/** The letters are drawn narrower than the font can be */
const SQUEEZE = 0.66
const TUNED_WIDTH = 1440
/** Radians, the prints lie slightly askew, every other one to the other side */
const TURNS = [-0.045, 0.035] as const

/** The same photo for phones and for large screens */
export interface Print {
  small: string
  large: string
}

interface Options {
  canvas: HTMLCanvasElement
  /** Lies in paper letters on the bottom of the tray */
  title: string
  prints: Print[]
  onProgress(share: number): void
  onLost(): void
  /** Stops the start if the page is gone before it is done */
  signal: AbortSignal
}

export type TrayView = Awaited<ReturnType<typeof openTray>>

/** Runs the head of "Photography": prints that develop in the tray, one after the other. */
export async function openTray({
  canvas,
  title,
  prints,
  onProgress,
  onLost,
  signal
}: Options) {
  const stage = createStage(canvas)
  const family = fontFamily('--font-roboto-flex')
  const font = (size: number) => `ultra-condensed 470 ${size}px ${family}`
  const images = new Map<number, Promise<ImageBitmap>>()

  function load(index: number) {
    const print = prints[index]
    if (!print) return
    let image = images.get(index)
    if (!image) {
      image = loadImage(stage.phone ? print.small : print.large)
      image.catch(() => images.delete(index))
      images.set(index, image)
    }
    return image
  }

  try {
    // First photo and font come on top
    const done = createProgress(trayShaders.length + 3, onProgress)
    const [first] = await Promise.all([
      load(0)?.finally(done),
      loadFonts(font(300)).finally(done),
      stage.gfx.warmUp(trayShaders, done)
    ])
    signal.throwIfAborted()

    const scene = createTray(stage.gfx)
    const { state } = scene
    let shown = first
    let turn = 0
    let wanted = 0
    /** Baseline of the title */
    let baseline = 0
    let last: [number, number] | undefined
    let started = false

    function drawTitle(width: number, height: number, ratio: number) {
      const { phone } = stage
      const sharpness = Math.min(1.5, ratio)
      const { canvas: sketch, context } = createSketch(
        width * sharpness,
        height * sharpness
      )
      context.scale(sharpness, sharpness)
      const setSize = (size: number) => {
        context.font = font(size)
        context.letterSpacing = `${(size * 0.006).toFixed(1)}px`
      }
      setSize(400)
      const room = phone ? width - 34 : width * 0.575
      const size = (400 * room) / (context.measureText(title).width * SQUEEZE)
      setSize(size)
      const x = phone ? 16 : width * 0.0335 - size * 0.012
      baseline = phone ? 118 + size * 0.74 : height * 0.185 + size * 0.735
      context.translate(x, baseline)
      context.scale(SQUEEZE, 1)
      // Squeezing thins the upright strokes, drawing them several times makes up for it
      for (let i = -2; i <= 2; i++) {
        context.fillText(title, i * size * 0.00425, 0)
      }
      scene.setText(sketch)
    }

    /** Where a print lies: middle and half its size */
    function place(image: ImageBitmap): [number, number, number, number] {
      const { width, height } = stage
      const shape = image.width / image.height
      if (stage.phone) {
        const half = Math.min(width * 0.43, 140 * shape)
        return [width * 0.5, baseline + 168, half, half / shape]
      }
      const half = Math.min(height * 0.265, (width * 0.252) / shape)
      return [width * 0.697, height * 0.512, half * shape, half]
    }

    const stopLight = watchLight((day) => {
      // The eyes need a moment when the light goes on
      if (started && day && !stage.still) state.flash = 1
      state.dayGoal = day
      if (!started || stage.still) state.day = day
      stage.wake()
    })

    stage.start({
      size(width, height, ratio) {
        const { phone } = stage
        scene.size(width, height)
        state.scale = phone ? 0.62 : width / TUNED_WIDTH
        state.lamp = phone
          ? [width * 0.7, 92, 50, 3]
          : [width * 0.8, height * 0.165, 112 * state.scale, 8 * state.scale]
        drawTitle(width, height, ratio)
        if (shown) scene.lay(shown, place(shown), TURNS[turn % 2] ?? 0, true)
        if (stage.still) scene.finish()
      },
      step(seconds, still) {
        started = true
        scene.step(seconds, still)
        return true
      },
      draw: () => scene.draw(),
      lost: onLost
    })
    void load(1)?.catch(() => undefined)

    return {
      /** Takes the print out and lays the next one in */
      async show(index: number) {
        wanted = index
        // Without its picture the old print stays
        const image = await load(index)?.catch(() => undefined)
        if (!image || wanted !== index || signal.aborted) return
        shown = image
        turn++
        const rect = place(image)
        scene.lay(image, rect, TURNS[turn % 2] ?? 0, stage.still)
        if (stage.still) scene.finish()
        else state.drop = [rect[0], rect[1], 26, -0.05]
        stage.wake()
        void load((index + 1) % prints.length)?.catch(() => undefined)
      },

      pointerMove(event: PointerEvent) {
        if (stage.still) return
        const [x, y] = stage.locate(event)
        if (last) {
          const way = Math.hypot(x - last[0], y - last[1])
          state.force = -Math.min(0.052, way * 0.0021)
        }
        last = [x, y]
        state.pointer = [x, y]
        stage.wake()
      },

      pointerDown(event: PointerEvent) {
        if (stage.still) return
        state.drop = [...stage.locate(event), 8, -0.22]
        stage.wake()
      },

      pointerLeave() {
        last = undefined
        state.force = 0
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

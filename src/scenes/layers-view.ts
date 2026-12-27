import { createLayers, LAYER_COUNT, layersShaders } from './layers'
import { watchLight } from './light'
import {
  configure,
  createProgress,
  fontFamily,
  loadFonts,
  loadImage
} from './scene'
import { createStage } from './stage'

/** Milliseconds: wait before taking apart, closing, and time for the new page */
const FIRST_OPENING = 700
const CLOSING = 380
const CHANGING = 620
/** Pixels between a layer and its name */
const LABEL_GAP = 34
/** Room for the sway of the stack, right of the names */
const LABEL_MARGIN = 44
const NEAREST = 3.55
const FARTHEST = 7

/** The same picture for phones and for large screens */
export interface Picture {
  small: string
  large: string
}

export interface Label {
  text: HTMLElement
  line: SVGPathElement
}

interface Options {
  canvas: HTMLCanvasElement
  /** Pictures of the finished pages */
  pages: Picture[]
  /** Source code for the lowest layer */
  code: string
  /** Names of the layers, from the bottom to the top */
  labels: Label[]
  /** Reports how much is ready, from 0 to 1 */
  onProgress(share: number): void
  onLost(): void
  /** Stops the start if the page is gone before it is done */
  signal: AbortSignal
}

export type LayersView = Awaited<ReturnType<typeof openLayers>>

/** Runs the head of "Development": the layers, their names and the way from one project to the next. */
export async function openLayers({
  canvas,
  pages,
  code,
  labels,
  onProgress,
  onLost,
  signal
}: Options) {
  const font = fontFamily('--font-roboto-mono')
  const stage = createStage(canvas)
  const detail = stage.phone ? 1 : 2
  const load = ({ small, large }: Picture) =>
    loadImage(stage.phone ? small : large)
  let apart = true
  let highlighted: number | undefined
  let time = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  try {
    // Post processing, first page and font come on top
    const done = createProgress(layersShaders.length + 3, onProgress)
    const [first] = await Promise.all([
      pages[0] && load(pages[0]).finally(done),
      loadFonts(`500 19px ${font}`).finally(done),
      stage.gfx.warmUp(layersShaders, done)
    ])
    signal.throwIfAborted()

    const scene = createLayers(stage.gfx)
    const { state } = scene
    scene.preparePages(pages.length, detail)
    if (first) scene.setPage(0, first)
    scene.setCode(code, font)
    scene.show(0, true)

    /** With reduced motion every change is there at once */
    const settle = () => {
      if (stage.still) {
        state.open = state.openGoal
        state.day = state.dayGoal
        state.light = [...state.lightGoal]
      }
      stage.wake()
    }

    const stopLight = watchLight((day) => {
      state.dayGoal = day
      if (!time) state.day = day
      settle()
    })

    function placeLabels() {
      if (stage.phone) return
      const shown = Math.max(0, Math.min(1, (state.open - 0.45) * 2.2))
      labels.forEach(({ text, line }, i) => {
        const [x, y] = scene.project(i, 1, 1)
        const dimmed = highlighted !== undefined && highlighted !== i
        text.style.transform = `translate(${(x + LABEL_GAP).toFixed(1)}px, ${(y - 18).toFixed(1)}px)`
        text.style.opacity = String(shown * (dimmed ? 0.4 : 1))
        text.style.visibility = shown > 0.02 ? 'visible' : 'hidden'
        line.setAttribute('d', `M${(x + 7).toFixed(1)} ${y.toFixed(1)}h27`)
        line.style.opacity = String(0.7 * shown)
      })
    }

    /** Moves the stack away until the names next to it fit into the window */
    function stepBack(width: number) {
      const { open } = state
      state.open = 1
      state.distance = NEAREST
      const overflows = () =>
        labels.some(
          ({ text }, i) =>
            scene.project(i, 1, 1)[0] + LABEL_GAP + text.offsetWidth >
            width - LABEL_MARGIN
        )
      while (state.distance < FARTHEST && overflows()) state.distance += 0.1
      state.open = open
    }

    if (stage.still) state.open = 1
    else {
      state.openGoal = 0
      timer = setTimeout(() => {
        state.openGoal = apart ? 1 : 0
        stage.wake()
      }, FIRST_OPENING)
    }

    stage.start({
      size(width, height) {
        scene.size(width, height)
        if (stage.phone) {
          configure(state, {
            target: [0.5, 0.48],
            distance: 4.5,
            focal: 1.6,
            top: 1
          })
          return
        }
        configure(state, {
          target: [Math.min(0.565, 0.5 + (width - 880) / 8600), 0.53],
          focal: 1.56,
          top: 0
        })
        stepBack(width)
      },
      step(seconds, still) {
        time += seconds
        scene.step(seconds)
        if (!still) state.azimuth = -0.56 + Math.sin(time * 0.13) * 0.07
        return true
      },
      draw() {
        scene.draw()
        placeLabels()
      },
      lost: onLost
    })

    // The other pages follow while the first one can already be seen
    const ready = new Set([0])
    let wanted = 0
    const arrival = pages.map(async (picture, i) => {
      if (i === 0) return
      const image = await load(picture)
      if (signal.aborted) return
      scene.setPage(i, image)
      ready.add(i)
    })
    arrival.forEach((page) => page.catch(() => undefined))

    return {
      /** Closes the stack, changes the page and opens it again */
      async show(index: number) {
        wanted = index
        clearTimeout(timer)
        if (!ready.has(index)) {
          // Without its picture the old page stays
          await arrival[index]?.catch(() => undefined)
          if (!ready.has(index) || wanted !== index || signal.aborted) return
        }
        if (stage.still) {
          scene.show(index, true)
          stage.wake()
          return
        }
        state.openGoal = 0.02
        stage.wake()
        timer = setTimeout(() => {
          scene.show(index)
          timer = setTimeout(() => {
            state.openGoal = apart ? 1 : 0
            stage.wake()
          }, CHANGING)
        }, CLOSING)
      },

      setApart(value: boolean) {
        apart = value
        state.openGoal = apart ? 1 : 0
        settle()
      },

      /** Lights up one layer, or all of them again */
      highlight(layer?: number) {
        highlighted = layer
        state.lightGoal = Array.from({ length: LAYER_COUNT }, (_, i) =>
          layer === undefined ? 1 : i === layer ? 1.15 : 0.14
        )
        settle()
      },

      pointerMove(event: { clientX: number; clientY: number }) {
        if (stage.phone) return
        const [x, y] = stage.locate(event)
        state.pointerGoal = [x / stage.width - 0.5, y / stage.height - 0.5]
        stage.wake()
      },

      dispose() {
        clearTimeout(timer)
        stopLight()
        stage.dispose()
      }
    }
  } catch (error) {
    stage.dispose()
    throw error
  }
}

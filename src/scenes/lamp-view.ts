import { createLamp, lampShaders } from './lamp'
import { watchLight } from './light'
import {
  balanceText,
  configure,
  createProgress,
  fontFamily,
  loadFonts
} from './scene'
import { createStage } from './stage'

/** The letters stop growing here, the hero does not get any higher */
const WIDEST = 1520
const TUNED_WIDTH = 1440
/** Milliseconds until the lamp wanders on by itself */
const LET_GO = 6000

interface Options {
  canvas: HTMLCanvasElement
  /**
   * Name of the room and beginning of a text, both embossed. Sizes and places
   * are the same as in Lamp.module.css, where the words stand while loading.
   */
  title: string
  opening: string
  onProgress(share: number): void
  onLost(): void
  /** Stops the start if the page is gone before it is done */
  signal: AbortSignal
}

export type LampView = Awaited<ReturnType<typeof openLamp>>

/** Runs the head of "Writing": the beginning of a text, embossed in paper under a reading lamp. */
export async function openLamp({
  canvas,
  title,
  opening,
  onProgress,
  onLost,
  signal
}: Options) {
  const stage = createStage(canvas)
  const family = fontFamily('--font-literata')

  try {
    // Post processing and fonts come on top
    const done = createProgress(lampShaders.length + 2, onProgress)
    await Promise.all([
      loadFonts(`520 200px ${family}`, `500 60px ${family}`).finally(done),
      stage.gfx.warmUp(lampShaders, done)
    ])
    signal.throwIfAborted()

    const scene = createLamp(stage.gfx)
    const { state } = scene
    let text = opening
    let time = 0
    let started = false
    /** Where the lamp rests: on the middle of the lines */
    let rest: [number, number] = [0, 0]
    let held: ReturnType<typeof setTimeout> | undefined

    /** Lets the lamp glide back to the lines */
    function release() {
      clearTimeout(held)
      held = undefined
      time = 0
      if (stage.still) state.goal = [...rest]
      stage.wake()
    }

    function emboss() {
      const { width, height, phone } = stage
      const wide = Math.min(width, WIDEST)
      const margin = phone ? 20 : Math.max(20, Math.min(64, width * 0.0335))
      const large = phone
        ? Math.min(width * 0.31, (width - 2 * margin) / (title.length * 0.51))
        : wide * 0.206
      const small = phone ? 33 : wide * 0.0535
      const baseline = (phone ? 118 : height * 0.115) + large * 0.74
      const first = baseline + (phone ? 74 : height * 0.158)

      scene.setText((context) => {
        context.textBaseline = 'alphabetic'
        context.font = `520 ${large}px ${family}`
        context.letterSpacing = `${-large * 0.03}px`
        context.fillText(title, margin + large * 0.012, baseline)

        context.font = `500 ${small}px ${family}`
        context.letterSpacing = '0px'
        const room = phone ? width - 2 * margin : wide * 0.82
        const lines = balanceText(context, text, room)
        lines.forEach((line, i) =>
          context.fillText(line, margin, first + i * small * 1.2)
        )
        rest = [
          margin + width * (phone ? 0.36 : 0.3),
          first + ((lines.length - 1) * 0.62 - 0.5) * small
        ]
      })
    }

    const stopLight = watchLight((day) => {
      state.dayGoal = day
      if (!started || stage.still) state.day = day
      stage.wake()
    })

    stage.start({
      size(width, height, ratio) {
        const { phone } = stage
        scene.size(width, height, ratio)
        configure(state, {
          scale: phone ? 0.62 : width / TUNED_WIDTH,
          radius: phone ? 400 : 330,
          lampHeight: 560,
          shift: [phone ? -560 : -600, -430],
          fixed: phone ? 0.82 : 0.8,
          shape: [phone ? 1 : 0.5, 1],
          on: 0.92,
          top: 0.5,
          bottom: phone ? 0.74 : 0.72
        })
        emboss()
        state.position = [...rest]
        state.goal = [...rest]
      },
      step(seconds, still) {
        started = true
        time += seconds
        if (!held && !still) {
          state.goal = [
            rest[0] + stage.width * 0.1 * Math.sin(time * 0.27),
            rest[1] + stage.height * 0.05 * Math.cos(time * 0.21)
          ]
        }
        // Nothing glides with reduced motion, the lamp is simply there
        scene.step(still ? 10 : seconds)
        return true
      },
      draw: () => scene.draw(),
      lost: onLost
    })

    return {
      setOpening(value: string) {
        text = value
        emboss()
        // Whoever asks for another beginning wants to read it
        release()
      },

      /** The lamp follows the pointer, and stays for a while after a touch */
      pointerMove(event: PointerEvent) {
        state.goal = stage.locate(event)
        clearTimeout(held)
        // With reduced motion it does not jump back on its own
        if (!stage.still) held = setTimeout(release, LET_GO)
        stage.wake()
      },

      /** A mouse that leaves the paper lets go at once, a lifted finger does not */
      pointerLeave(event: PointerEvent) {
        if (event.pointerType === 'mouse') release()
      },

      dispose() {
        clearTimeout(held)
        stopLight()
        stage.dispose()
      }
    }
  } catch (error) {
    stage.dispose()
    throw error
  }
}

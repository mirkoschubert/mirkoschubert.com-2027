import type { Gfx, ShaderSource, Target } from './gfx'
import { approach, mixColor } from './scene'
import { trayFragment, waterFragment } from './shaders/tray'

/** Middle x, middle y, half width, half height */
type Rect = [number, number, number, number]

/** Pixels per cell of the water surface */
const CELL = 4.6

export const trayShaders: ShaderSource[] = [[waterFragment], [trayFragment]]

/**
 * Photography: a developing tray from above. The wave equation runs on the GPU,
 * with refraction, caustics and the safelight on top. Moving the developer
 * brings the print up faster.
 */
export function createTray(gfx: Gfx) {
  const { gl } = gfx
  const water = gfx.createProgram(waterFragment)
  const surface = gfx.createProgram(trayFragment)
  const text = gfx.createTexture()
  const white = [255, 255, 255, 255]
  let printA = gfx.createTexture(white)
  let printB = gfx.createTexture(white)
  let rectA: Rect = [0, 0, 10, 10]
  let rectB: Rect = [0, 0, 10, 10]
  let turnA = 0
  let turnB = 0
  /** Change from the old print to the new one, from 0 to 1 */
  let change = 1
  let wipe = false
  let width = 1
  let height = 1
  let columns = 0
  let rows = 0
  let time = 0
  let buffers: [Target, Target] | undefined

  const state = {
    scale: 1,
    day: 0,
    dayGoal: 0,
    flash: 0,
    /** The safelight as a box: middle x, middle y, half width, half height */
    lamp: [0, 0, 60, 24] as Rect,
    /** How fast a print develops */
    rate: 0.15,
    pointer: [-99, -99] as [number, number],
    force: 0,
    /** Next drop: x, y, size, force */
    drop: undefined as [number, number, number, number] | undefined,
    bottom: 0.9,
    top: 0.85,
    page: [0.094, 0.013, 0.009],
    pageDay: [0.93, 0.93, 0.925]
  }

  function flow(seconds: number, tilt: number) {
    if (!buffers) return
    for (let i = 0; i < 2; i++) {
      const drop = i === 0 ? state.drop : undefined
      const [x, y] = drop ?? state.pointer
      const current: Target = buffers[0]
      const next: Target = buffers[1]
      gfx.drawTo(next)
      water
        .use()
        .set({
          uState: current,
          uSize: [columns, rows],
          uTouch: [
            (x / width) * columns,
            (1 - y / height) * rows,
            drop?.[2] ?? 5.5,
            wipe ? -9000 : state.rate
          ],
          uForce: drop?.[3] ?? state.force,
          uTilt: tilt,
          uDelta: Math.max(seconds, 0.001) * 0.5,
          uStiffness: 0.48
        })
        .draw()
      buffers = [next, current]
    }
    state.drop = undefined
    state.force *= 0.72
    wipe = false
  }

  return {
    state,

    size(w: number, h: number) {
      const changed =
        !buffers || Math.abs(w - width) > 2 || Math.abs(h - height) > 2
      width = w
      height = h
      if (!changed) return
      columns = Math.max(64, Math.round(w / CELL))
      rows = Math.max(64, Math.round(h / CELL))
      buffers?.forEach((buffer) => buffer.dispose())
      buffers = [
        gfx.createTarget(columns, rows, { float: true }),
        gfx.createTarget(columns, rows, { float: true })
      ]
    },

    /** Lays a print into the tray, turned by an angle */
    lay(image: TexImageSource, rect: Rect, turn: number, atOnce = false) {
      if (atOnce) change = 1
      else {
        ;[printA, printB] = [printB, printA]
        rectA = rectB
        turnA = turnB
        change = 0
      }
      gfx.upload(printB, image)
      rectB = rect
      turnB = turn
      wipe = !atOnce
    },

    /** Shows the print fully developed */
    finish() {
      if (!buffers) return
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffers[0].framebuffer)
      gl.clearColor(0, 0, 1, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      change = 1
    },

    /** White letters on black, lying on the bottom of the tray */
    setText(source: TexImageSource) {
      gfx.upload(text, source)
    },

    step(seconds: number, still = false) {
      time += seconds
      change = Math.min(1, change + seconds / 1.1)
      state.day = approach(state.day, state.dayGoal, seconds, 5)
      state.flash *= Math.exp(-seconds * 3.4)
      if (!still) {
        flow(
          seconds,
          Math.sin(time * 1.25) * 0.55 + Math.sin(time * 0.61 + 1) * 0.4
        )
      }
    },

    draw(target?: Target) {
      if (!buffers) return
      const drift = Math.sin(time * 0.8) * 3 * state.scale
      const sway = Math.sin(time * 0.55) * 0.004
      const aside = change * change * width * 0.9
      const turn = (angle: number) => [
        Math.cos(angle + sway),
        Math.sin(angle + sway)
      ]
      gfx.drawTo(target)
      surface
        .use()
        .set({
          uState: buffers[0],
          uPrintA: printA,
          uPrintB: printB,
          uText: text,
          uSize: [columns, rows],
          uRes: [width, height],
          uDpr: (target?.width ?? gfx.canvas.width) / width,
          uLight: state.day,
          uFlash: state.flash,
          uMix: change,
          uTime: time,
          uScale: state.scale,
          uRectA: [rectA[0] + aside, rectA[1] + drift, rectA[2], rectA[3]],
          uRectB: [rectB[0], rectB[1] + drift, rectB[2], rectB[3]],
          uTurnA: turn(turnA),
          uTurnB: turn(turnB),
          uLamp: state.lamp,
          uPage: mixColor(state.page, state.pageDay, state.day),
          uBottom: state.bottom,
          uTop: state.top
        })
        .draw()
    }
  }
}

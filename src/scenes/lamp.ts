import type { Gfx, ShaderSource, Target } from './gfx'
import { approach, createSketch, mixColor } from './scene'
import { blurFragment, lampFragment } from './shaders/lamp'

export const lampShaders: ShaderSource[] = [[blurFragment], [lampFragment]]

/**
 * Writing: letters embossed in paper, only a reading lamp makes them visible.
 * Grazing light with real shadows.
 */
export function createLamp(gfx: Gfx) {
  const { gl } = gfx
  const blur = gfx.createProgram(blurFragment)
  const paper = gfx.createProgram(lampFragment)
  const letters = gfx.createTexture()
  let blurred: [Target, Target] | undefined
  let width = 1
  let height = 1
  let ratio = 1
  let time = 0

  const state = {
    scale: 1,
    /** The lamp follows its goal */
    position: [0, 0] as [number, number],
    goal: [0, 0] as [number, number],
    lampHeight: 120,
    radius: 420,
    /** Shape of the pool of light, for example wider than high */
    shape: [1, 1] as [number, number],
    /** Moves the direction of the light away from the pool */
    shift: [0, 0] as [number, number],
    /** 1 lets the light come from the same side everywhere */
    fixed: 0,
    on: 1,
    color: [1, 0.775, 0.505],
    day: 0,
    dayGoal: 0,
    bottom: 0.86,
    top: 1,
    page: [0.047, 0.04, 0.035],
    pageDay: [0.949, 0.945, 0.933]
  }

  return {
    state,

    size(w: number, h: number, r: number) {
      width = w
      height = h
      ratio = r
    },

    /** Draws text white on black and turns it into a soft height map */
    setText(write: (context: CanvasRenderingContext2D) => void) {
      const k = Math.min(2, 2300 / width, Math.max(1, ratio))
      const { canvas, context } = createSketch(
        Math.round(width * k),
        Math.round(height * k)
      )
      context.scale(k, k)
      write(context)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gfx.upload(letters, canvas, { mono: true })
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)

      const half = Math.min(k, 1.5) / 1.5
      const w = Math.max(2, Math.round(width * half))
      const h = Math.max(2, Math.round(height * half))
      blurred?.forEach((target) => target.dispose())
      const [across, down] = (blurred = [
        gfx.createTarget(w, h),
        gfx.createTarget(w, h)
      ])
      const reach = state.scale * 0.62
      gfx.drawTo(across)
      blur
        .use()
        .set({
          uSource: letters,
          uDirection: [reach / width, 0],
          uSize: [w, h]
        })
        .draw()
      gfx.drawTo(down)
      blur
        .use()
        .set({
          uSource: across,
          uDirection: [0, reach / height],
          uSize: [w, h]
        })
        .draw()
    },

    step(seconds: number) {
      time += seconds
      state.position = [
        approach(state.position[0], state.goal[0], seconds, 6),
        approach(state.position[1], state.goal[1], seconds, 6)
      ]
      state.day = approach(state.day, state.dayGoal, seconds, 5)
    },

    draw(target?: Target, offset: [number, number] = [0, 0]) {
      const flicker =
        1 + Math.sin(time * 1.7) * 0.006 + Math.sin(time * 4.1) * 0.004
      gfx.drawTo(target)
      paper
        .use()
        .set({
          uText: letters,
          uHeight: blurred?.[1] ?? letters,
          uRes: [width, height],
          uDpr: (target?.width ?? gfx.canvas.width) / width,
          uScale: state.scale,
          uLamp: [
            ...state.position,
            state.lampHeight * state.scale,
            state.radius * state.scale
          ],
          uDay: state.day,
          uPower: 1.55 * state.on * flicker,
          uTime: time,
          uTop: state.top,
          uOffset: offset,
          uShift: state.shift.map((v) => v * state.scale),
          uShape: state.shape,
          uBottom: state.bottom,
          uFixed: state.fixed,
          uColor: state.color,
          uPage: mixColor(state.page, state.pageDay, state.day)
        })
        .draw()
    }
  }
}

import type { Gfx, ShaderSource, Target } from './gfx'
import { createSketch, mixColor } from './scene'
import { calmFragment, pianoFragment } from './shaders/piano'

type Vector = [number, number, number]

const KEYS = 88
/** Middles of the five black keys within an octave, one unit is one white key */
const BLACK_KEYS = [0.903, 2.097, 3.854, 5, 6.146]
const KEY_LENGTH = 6.38
const BLACK_HEIGHT = 0.5
/** Frames after which the picture counts as finished */
const SETTLED_AFTER = 70

/** Frames that count at most, around a moving key, behind the keys, and while everything moves */
const MEMORY = 220
const MEMORY_KEYS = 6
const MEMORY_BOARD = 40
const MEMORY_ALL = 5
/** Distances the filter against grain looks at, in pixels */
const CALM_STEPS = [1, 2, 4]

export const pianoShaders: ShaderSource[] = [[pianoFragment], [calmFragment]]

const normalize = (v: Vector): Vector => {
  const length = Math.hypot(...v)
  return [v[0] / length, v[1] / length, v[2] / length]
}
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
]

/**
 * Music: the keyboard of a grand piano, with the measures of a real one. Every
 * pixel follows real rays of light and is averaged over many frames, which gives
 * soft shadows, reflections and depth of field.
 */
export function createPiano(gfx: Gfx) {
  const program = gfx.createProgram(pianoFragment)
  const calm = gfx.createProgram(calmFragment)
  const lettering = gfx.createTexture([0, 0, 0, 255])
  const keys = new Float32Array(KEYS)
  const keyGoals = new Float32Array(KEYS)
  const keyMemory = new Float32Array(KEYS).fill(MEMORY)
  let width = 1
  let height = 1
  let time = 0
  let frame = 0
  /** Frames gathered since the light or the camera last moved */
  let gathered = 0
  /** Frames since a key last moved */
  let keysRest = MEMORY
  let previous: Target | undefined
  let next: Target | undefined
  /** One target for every distance of the filter */
  let calmed: Target[] = []

  const state = {
    eye: [10.2, 7.4, 14.2] as Vector,
    lookAt: [23.4, 2.35, -5.4] as Vector,
    focal: 1.6,
    target: [0.5, 0.5] as [number, number],
    lens: 0.1,
    /** Where the title lies on the fallboard: left, bottom, width, height */
    field: [13.6, 1.25, 14.6, 7.1] as [number, number, number, number],
    /** Colours of the two softboxes */
    colorA: [1, 0.3, 0.1],
    colorB: [0.1, 0.6, 0.5],
    colorAGoal: [1, 0.3, 0.1],
    colorBGoal: [0.1, 0.6, 0.5],
    lightA: [10, 15, 3.5] as Vector,
    lightB: [37, 13.5, 2] as Vector,
    pointer: [0, 0] as [number, number],
    pointerGoal: [0, 0] as [number, number],
    /** Loudness, makes the light brighter */
    pulse: 0,
    pulseGoal: 0,
    day: 0,
    dayGoal: 0,
    glow: 0.3,
    exposure: 1.15,
    bottom: 0.86,
    top: 0.5,
    page: [0.0235, 0.0235, 0.0235],
    pageDay: [0.945, 0.942, 0.935]
  }

  function camera() {
    const eye: Vector = [
      state.eye[0] + state.pointer[0] * 2.6,
      state.eye[1] - state.pointer[1] * 1.1,
      state.eye[2]
    ]
    const forward = normalize([
      state.lookAt[0] - eye[0],
      state.lookAt[1] - eye[1],
      state.lookAt[2] - eye[2]
    ])
    const right = normalize(cross(forward, [0, 1, 0]))
    return { eye, forward, right, up: cross(right, forward) }
  }

  /** Frames behind the least even part of the picture */
  const evenness = () => Math.min(gathered, MEMORY_KEYS + keysRest)

  return {
    state,

    /** Lays a title into the fallboard, as wide as the field allows */
    setTitle(title: string, font: (size: number) => string, fill = 0.97) {
      const w = 2048
      const h = Math.round((w * state.field[3]) / state.field[2])
      const { canvas, context } = createSketch(w, h)
      const measure = (size: number) => {
        context.font = font(size)
        context.letterSpacing = `${-size * 0.006}px`
        return context.measureText(title)
      }
      const trial = measure(600)
      const text = measure(
        600 *
          Math.min(
            (w * fill) / trial.width,
            (h * 0.94) /
              (trial.actualBoundingBoxAscent + trial.actualBoundingBoxDescent)
          )
      )
      context.fillText(title, 12, h * 0.97 - text.actualBoundingBoxDescent)
      gfx.upload(lettering, canvas)
      gathered = 0
    },

    size(w: number, h: number) {
      width = w
      height = h
      gathered = 0
    },

    /** Key under the pointer, 0 to 87 */
    keyAt(x: number, y: number): number | undefined {
      const { eye, forward, right, up } = camera()
      const px = (x - width * state.target[0]) / height
      const py = (y - height * state.target[1]) / height
      const [dx, dy, dz] = forward.map(
        (v, i) => v * state.focal + (right[i] ?? 0) * px - (up[i] ?? 0) * py
      ) as Vector
      if (dy >= 0) return

      const onBlack = (BLACK_HEIGHT - eye[1]) / dy
      const bx = eye[0] + dx * onBlack
      const bz = eye[2] + dz * onBlack
      if (bz < -2.35 && bz > -KEY_LENGTH) {
        for (let i = 4; i < 40; i++) {
          const octave = Math.floor(i / 5)
          const middle = 7 * octave - 5 + (BLACK_KEYS[i % 5] ?? 0)
          if (Math.abs(bx - middle) < 0.3) {
            return 12 * octave + ([1, 3, 6, 8, 10][i % 5] ?? 0) - 9
          }
        }
      }

      const onWhite = -eye[1] / dy
      const wx = eye[0] + dx * onWhite
      const wz = eye[2] + dz * onWhite
      if (wz < -KEY_LENGTH || wz > 0.4 || wx < 0 || wx >= 52) return
      const white = Math.floor(wx) + 5
      const step = white % 7
      return (
        12 * Math.floor(white / 7) + (step < 3 ? step * 2 : step * 2 - 1) - 9
      )
    },

    press(key: number, depth = 1) {
      if (key >= 0 && key < KEYS) keyGoals[key] = depth
    },

    releaseAll() {
      keyGoals.fill(0)
    },

    step(seconds: number) {
      time += seconds
      let unrest = 0
      keysRest = Math.min(MEMORY, keysRest + 1)
      for (let i = 0; i < KEYS; i++) {
        const goal = keyGoals[i] ?? 0
        const now = keys[i] ?? 0
        const way = goal - now
        if (!way) {
          keyMemory[i] = Math.min(MEMORY, (keyMemory[i] ?? 0) + 1)
          continue
        }
        // Down faster than up
        const moved = now + way * (1 - Math.exp(-seconds * (way > 0 ? 42 : 20)))
        keys[i] = Math.abs(goal - moved) < 0.004 ? goal : moved
        keyMemory[i] = MEMORY_KEYS
        keysRest = 0
      }

      const share = 1 - Math.exp(-seconds * 3.2)
      const follow = (values: number[], goals: number[], from: number) => {
        let way = 0
        for (let i = 0; i < values.length; i++) {
          const difference = (goals[i] ?? 0) - (values[i] ?? 0)
          values[i] = (values[i] ?? 0) + difference * share
          way += Math.abs(difference)
        }
        if (way > from) unrest += way
      }
      follow(state.colorA, state.colorAGoal, 0.01)
      follow(state.colorB, state.colorBGoal, 0.01)
      follow(state.pointer, state.pointerGoal, 0.002)

      state.pulse +=
        (state.pulseGoal - state.pulse) * (1 - Math.exp(-seconds * 9))

      const dayWay = state.dayGoal - state.day
      state.day += dayWay * (1 - Math.exp(-seconds * 6))
      if (Math.abs(dayWay) > 0.004) unrest += 1

      // While something moves, older frames may only count a little
      if (unrest > 0.0015) gathered = Math.min(gathered, MEMORY_ALL)
    },

    draw(target?: Target) {
      const w = target?.width ?? gfx.canvas.width
      const h = target?.height ?? gfx.canvas.height
      if (!previous || !next || previous.width !== w || previous.height !== h) {
        previous?.dispose()
        next?.dispose()
        calmed.forEach((target) => target.dispose())
        previous = gfx.createTarget(w, h, { float: true })
        next = gfx.createTarget(w, h, { float: true })
        // Only the last one is seen by post processing, which needs smaller versions
        calmed = CALM_STEPS.map((_, i) =>
          gfx.createTarget(w, h, {
            float: true,
            mipmaps: i === CALM_STEPS.length - 1
          })
        )
        gathered = 0
      }
      const { eye, forward, right, up } = camera()
      // Brighter lights and a longer exposure look the same, but this way no
      // gathered light is lost. Daylight has a fixed exposure and does not pulse.
      const brightness = 1 + state.pulse * 0.55
      const sway = state.pointer[0] * 3
      const spot = state.field[0] + state.pointer[0] * 34
      gathered++
      frame = (frame + 1) % 100_000

      gfx.drawTo(next)
      program
        .use()
        .set({
          uPrevious: previous,
          uName: lettering,
          uRes: [width, height],
          uTarget: [width * state.target[0], height * state.target[1]],
          uDpr: w / width,
          uGathered: Math.min(gathered, MEMORY),
          uBoardMemory: MEMORY_BOARD + keysRest,
          uMemory: keyMemory,
          uDay: state.day,
          uLens: state.lens,
          uFocus: Math.hypot(
            state.lookAt[0] - eye[0],
            state.lookAt[1] - eye[1],
            state.lookAt[2] - eye[2]
          ),
          uFrame: frame,
          uEye: eye,
          uForward: forward,
          uRight: right,
          uUp: up,
          uFocal: state.focal,
          uColorA: state.colorA,
          uColorB: state.colorB,
          uLightA: [state.lightA[0] + sway, state.lightA[1], state.lightA[2]],
          uLightB: [state.lightB[0] + sway, state.lightB[1], state.lightB[2]],
          uSpotA: [spot - 9, 11, 17],
          uSpotB: [spot + 24, 9, 15],
          uField: state.field,
          uKeys: keys
        })
        .draw()
      const drawn = next
      next = previous
      previous = drawn

      // The more frames there are, the less has to be smoothed over
      let smoothed = drawn
      for (const [i, distance] of CALM_STEPS.entries()) {
        const into = calmed[i]
        if (!into) break
        gfx.drawTo(into)
        calm
          .use()
          .set({
            uSource: smoothed,
            uStep: distance,
            uLast: i === CALM_STEPS.length - 1 ? 1 : 0,
            uStrength: 0.01 + 0.14 / Math.sqrt(evenness())
          })
          .draw()
        smoothed = into
      }

      gfx.postProcess(smoothed, target, {
        glow: state.glow * (1 - state.day),
        time,
        exposure: state.exposure * brightness,
        day: state.day,
        grain: 0.01,
        bottom: state.bottom,
        top: state.top * (1 - state.day),
        page: mixColor(state.page, state.pageDay, state.day)
      })
    },

    get settled() {
      return evenness() > SETTLED_AFTER
    }
  }
}

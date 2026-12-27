import type { Gfx, ShaderSource, Target } from './gfx'
import { approach, createSketch, mixColor, smooth } from './scene'
import {
  FIGURE_DEPTH,
  lightsFragment,
  MAX_LIGHTS,
  plasterFragment,
  TITLE_DEPTH
} from './shaders/lights'

const CAMERA_DISTANCE = 7
/** The picture is finished after this many frames, more would hardly show */
const MAX_FRAMES = 160
const LETTERS_WIDTH = 1536
/** Height of the figure divided by its width */
const FIGURE_SHAPE = 0.981

type Vector = readonly [number, number, number]

interface Light {
  /** Relative to the figure */
  at: Vector
  color: Vector
}

/** In the order of the rooms. Matches the accents in config/rooms.ts, a sixth one stands by. */
const lights: Light[] = [
  { at: [-5, 0.55, 4.5], color: [0.07, 0.34, 1.7] },
  { at: [-2.45, -0.8, 4.9], color: [1.6, 0.52, 0.05] },
  { at: [0.3, 1.35, 5.2], color: [1.75, 0.06, 0.02] },
  { at: [2.55, -0.6, 4.8], color: [1.42, 0.86, 0.09] },
  { at: [4.9, 0.75, 4.4], color: [0.4, 0.6, 0.84] },
  { at: [-3.7, 1.6, 5], color: [0.25, 1.1, 0.6] }
]

export const lightsShaders: ShaderSource[] = [
  [plasterFragment],
  [lightsFragment]
]

/** How strongly a light arrives in the middle of the face, to balance the colours */
function strengthOf([x, y, z]: Vector) {
  const depth = z - FIGURE_DEPTH
  const distance = Math.hypot(x, y, depth)
  const angle = (x * x + y * y + depth * z) / distance / Math.hypot(x, y, z)
  const cone = smooth(Math.max(0, Math.min(1, (angle - 0.66) / 0.325)))
  return (
    (((depth / distance) * cone * (0.35 + 0.65 * cone)) / distance ** 2) * 30
  )
}

/** About me: one light for each room throws the same figure onto the wall. */
export function createLights(gfx: Gfx) {
  const plasterProgram = gfx.createProgram(plasterFragment)
  const program = gfx.createProgram(lightsFragment)
  const figureTexture = gfx.createTexture([0, 0, 0, 0])
  const titleTexture = gfx.createTexture([0, 0, 0, 255])
  let plaster: Target | undefined
  /** Last picture and the one being drawn, they take turns */
  let buffers: [Target, Target] | undefined
  let width = 1
  let height = 1
  let time = 0
  let frame = 0
  /** Frames since something moved */
  let rest = 0

  const state = {
    count: 5,
    /** How bright every light is, and is going to be */
    on: Array<number>(MAX_LIGHTS).fill(0),
    onGoal: Array<number>(MAX_LIGHTS).fill(1),
    pointer: [0, 0] as [number, number],
    pointerGoal: [0, 0] as [number, number],
    day: 0,
    dayGoal: 0,
    focal: 1.4,
    lens: 0.016,
    /** Middle, lower edge and width in pixels */
    figure: [1040, 940, 800] as [number, number, number],
    /** Left, top, width and height in pixels */
    title: [48, 110, 520, 440] as [number, number, number, number],
    glow: 0.2,
    exposure: 0.72,
    page: [0.0235, 0.0235, 0.0235],
    pageDay: [0.945, 0.942, 0.935],
    bottom: 0.84,
    top: 0.35
  }

  /** Where a pixel lies on a layer at some distance from the wall */
  const project = (x: number, y: number, depth: number) =>
    [
      (((x - width / 2) / height) * (CAMERA_DISTANCE - depth)) / state.focal,
      (((height / 2 - y) / height) * (CAMERA_DISTANCE - depth)) / state.focal
    ] as const

  function drawPlaster() {
    const size = [1600, 1000] as const
    const target = gfx.createTarget(...size, { float: true, mipmaps: true })
    gfx.drawTo(target)
    plasterProgram.use().set({ uSize: size }).draw()
    target.generateMipmaps()
    return target
  }

  function buffersFor(w: number, h: number) {
    if (buffers?.[0].width === w && buffers[0].height === h) return buffers
    buffers?.forEach((buffer) => buffer.dispose())
    const options = { float: true, mipmaps: true }
    rest = 0
    return (buffers = [
      gfx.createTarget(w, h, options),
      gfx.createTarget(w, h, options)
    ])
  }

  return {
    state,

    setFigure(image: ImageBitmap) {
      gfx.upload(figureTexture, image)
      rest = 0
    },

    /** Lines that start at the left and fill the width of the area */
    setTitle(lines: string[], font: (size: number) => string) {
      const [, , areaWidth, areaHeight] = state.title
      const { canvas, context } = createSketch(
        LETTERS_WIDTH,
        Math.max(64, Math.round((LETTERS_WIDTH * areaHeight) / areaWidth))
      )
      const prepare = (size: number) => {
        context.font = font(size)
        context.letterSpacing = `${-size * 0.006}px`
      }
      prepare(500)
      const longest = Math.max(
        ...lines.map((line) => context.measureText(line).width)
      )
      const size = Math.min(
        (500 * canvas.width * 0.985) / longest,
        canvas.height / (lines.length * 0.86 + 0.12)
      )
      prepare(size)
      context.textBaseline = 'alphabetic'
      lines.forEach((line, i) =>
        context.fillText(line, 6, size * (0.93 + i * 0.86))
      )
      gfx.upload(titleTexture, canvas, { mono: true })
      rest = 0
    },

    size(w: number, h: number) {
      width = w
      height = h
      rest = 0
    },

    /** Starts the picture over, for a change that does not glide */
    refresh() {
      rest = 0
    },

    get settled() {
      return rest >= MAX_FRAMES
    },

    step(seconds: number) {
      time += seconds
      let movement = 0
      state.on = state.on.map((value, i) => {
        const goal = i < state.count ? (state.onGoal[i] ?? 0) : 0
        if (goal === value) return value
        movement += Math.abs(goal - value)
        const next = approach(value, goal, seconds, goal > value ? 7 : 9)
        return Math.abs(goal - next) < 0.003 ? goal : next
      })
      const [x, y] = state.pointer
      const [goalX, goalY] = state.pointerGoal
      const swing = Math.abs(goalX - x) + Math.abs(goalY - y)
      state.pointer = [
        approach(x, goalX, seconds, 3.2),
        approach(y, goalY, seconds, 3.2)
      ]
      if (swing > 0.002) movement += swing
      if (Math.abs(state.dayGoal - state.day) > 0.004) {
        movement++
        state.day = approach(state.day, state.dayGoal, seconds, 6)
      } else state.day = state.dayGoal
      // A little of the last pictures stays, that keeps the noise down
      if (movement > 0.0015) rest = Math.min(rest, 3)
    },

    draw(target?: Target) {
      plaster ??= drawPlaster()
      const w = target?.width ?? gfx.canvas.width
      const h = target?.height ?? gfx.canvas.height
      const [before, next] = buffersFor(w, h)
      rest++
      frame = (frame + 1) % 100_000

      const { on, day, figure, title, pointer } = state
      const [figureLeft, figureBottom] = project(
        figure[0] - figure[2] / 2,
        figure[1],
        FIGURE_DEPTH
      )
      const figureWidth =
        ((figure[2] / height) * (CAMERA_DISTANCE - FIGURE_DEPTH)) / state.focal
      const [titleLeft, titleBottom] = project(
        title[0],
        title[1] + title[3],
        TITLE_DEPTH
      )
      const perPixel = (CAMERA_DISTANCE - TITLE_DEPTH) / state.focal / height
      const middle = [
        figureLeft + figureWidth * 0.5,
        figureBottom + figureWidth * 0.6
      ] as const
      const titleMiddle = [
        titleLeft + title[2] * perPixel * 0.5,
        titleBottom + title[3] * perPixel * 0.5
      ] as const
      const swing = [pointer[0] * 2.2, -pointer[1] * 1.2] as const

      const places: number[] = []
      const titlePlaces: number[] = []
      const colors: number[] = []
      const tints: number[] = []
      const all = [0, 0, 0]
      const lit = [0, 0, 0]
      const arriving = [0, 0, 0]
      lights.forEach(({ at, color }, i) => {
        const power = on[i] ?? 0
        const most = Math.max(...color)
        places.push(
          middle[0] + at[0] + swing[0],
          middle[1] + at[1] + swing[1],
          at[2]
        )
        titlePlaces.push(
          titleMiddle[0] + at[0] + swing[0],
          titleMiddle[1] + at[1] * 1.6 + swing[1],
          at[2]
        )
        colors.push(...color.map((value) => value * power))
        tints.push(...color.map((v) => 0.16 + 0.84 * (v / most) ** 0.6))
        if (i >= state.count) return
        const strength = strengthOf(at)
        color.forEach((value, channel) => {
          all[channel]! += value
          lit[channel]! += value * power
          arriving[channel]! += value * strength
        })
      })

      // The title takes the colour of the lights that are on
      const share = lit.map((value, channel) => value / (all[channel] || 1))
      const most = Math.max(...share, 0.001)
      const tone = share.map(
        (value) =>
          ((value / most) * 0.82 + 0.18 * Math.min(1, most * 4)) *
          Math.min(1, most * 5)
      )

      gfx.drawTo(next)
      program
        .use()
        .set({
          uBefore: before,
          uFigure: figureTexture,
          uTitle: titleTexture,
          uPlaster: plaster,
          uRes: [width, height],
          uCenter: [width / 2, height / 2],
          uDpr: w / width,
          uAlpha: rest <= 1 ? 1 : Math.max(1 / rest, 1 / MAX_FRAMES),
          uDay: day,
          uFocal: state.focal,
          uLens: state.lens,
          uFrame: frame,
          uCount: Math.min(state.count, MAX_LIGHTS),
          uCamera: [pointer[0] * 0.55, -pointer[1] * 0.3, CAMERA_DISTANCE],
          uFigureArea: [
            figureLeft,
            figureBottom,
            figureWidth,
            figureWidth * FIGURE_SHAPE
          ],
          uTitleArea: [
            titleLeft,
            titleBottom,
            title[2] * perPixel,
            title[3] * perPixel
          ],
          uLight: places,
          uTitleLight: titlePlaces,
          uColor: colors,
          uTint: tints,
          uOn: on,
          uTitleShade:
            0.52 /
            (0.45 +
              0.55 *
                Math.max(
                  1,
                  on.reduce((a, b) => a + b, 0)
                )),
          uBalance: arriving.map((value) => 1 / value),
          uTone: tone,
          uAim: [...middle, 0]
        })
        .draw()
      buffers = [next, before]

      gfx.postProcess(next, target, {
        glow: state.glow * (1 - day),
        time,
        exposure: state.exposure,
        day,
        grain: 0.01,
        bottom: state.bottom,
        top: state.top * (1 - day),
        page: mixColor(state.page, state.pageDay, day)
      })
    }
  }
}

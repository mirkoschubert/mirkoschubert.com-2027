import type { Gfx, ImageStack, ShaderSource, Target } from './gfx'
import { approach, createSketch, mixColor, smooth } from './scene'
import { layersFragment } from './shaders/layers'

export const LAYER_COUNT = 5
/** The shader measures in pages of this width */
const PAGE_WIDTH = 1024
const PAGE_RATIO = 16 / 9
const CODE_WIDTH = 1536
const CODE_HEIGHT = 864
const CODE_LINE = 24
const CODE_COLUMN = 62

export const layersShaders: ShaderSource[] = [[layersFragment]]

export type LayersScene = ReturnType<typeof createLayers>

/**
 * Development: a website, taken apart into its layers. The source code of this
 * scene at the bottom, then grid, blocks, lines and the finished page on top.
 */
export function createLayers(gfx: Gfx) {
  const program = gfx.createProgram(layersFragment)
  const code = gfx.createTexture()
  let pages: ImageStack | undefined
  let pageWidth = PAGE_WIDTH
  /** How far the layers below each page are held back, bright pages would outshine everything */
  let calm: number[] = []
  let width = 1
  let height = 1
  let time = 0
  let speed = 0
  // Fading from one page to the next
  let from = 0
  let to = 0
  let fade = 0

  const state = {
    /** Centre of the stack on the canvas, from 0 to 1 */
    target: [0.655, 0.515] as [number, number],
    azimuth: -0.56,
    elevation: 0.585,
    distance: 3.7,
    focal: 1.62,
    /** 0 is put together, 1 is taken apart */
    open: 0,
    openGoal: 1,
    day: 0,
    dayGoal: 0,
    pointer: [0, 0] as [number, number],
    pointerGoal: [0, 0] as [number, number],
    light: [1, 1, 1, 1, 1],
    lightGoal: [1, 1, 1, 1, 1],
    glow: 0.42,
    bottom: 0.88,
    top: 1,
    page: [0.027, 0.028, 0.031],
    pageDay: [0.955, 0.955, 0.955]
  }

  const azimuth = () => state.azimuth + state.pointer[0] * 0.22
  const elevation = () => state.elevation - state.pointer[1] * 0.12

  return {
    state,

    /** Makes room for a number of pages, "detail" times as large as usual */
    preparePages(count: number, detail = 1) {
      pageWidth = PAGE_WIDTH * detail
      pages = gfx.createStack(pageWidth, pageWidth / PAGE_RATIO, count)
      calm = Array.from({ length: count }, () => 1)
    },

    setPage(index: number, image: ImageBitmap) {
      if (!pages) return
      const pageHeight = pageWidth / PAGE_RATIO
      const { canvas, context } = createSketch(pageWidth, pageHeight)
      const scale = Math.max(pageWidth / image.width, pageHeight / image.height)
      context.imageSmoothingQuality = 'high'
      // From the top left, where logos are. Only the right and the bottom are cut.
      context.drawImage(image, 0, 0, image.width * scale, image.height * scale)
      pages.put(index, canvas)
      pages.finish()
      calm[index] = 1 / (1 + 1.6 * brightness(canvas))
    },

    /** Prints source code in two columns */
    setCode(source: string, font: string) {
      const { canvas, context } = createSketch(CODE_WIDTH, CODE_HEIGHT)
      context.font = `500 19px ${font}`
      context.textBaseline = 'top'
      const rows = Math.floor((CODE_HEIGHT - 30) / CODE_LINE)
      source
        .split('\n')
        .flatMap((line) => wrapCode(line, CODE_COLUMN))
        .slice(0, rows * 2)
        .forEach((line, i) => {
          const comment = /^\s*(\/\*|\*|\/\/)/.test(line)
          context.fillStyle = comment ? '#8a8a8a' : '#fff'
          context.fillText(
            line,
            28 + Math.floor(i / rows) * 756,
            22 + (i % rows) * CODE_LINE
          )
        })
      gfx.upload(code, canvas, { mono: true })
    },

    show(index: number, atOnce = false) {
      if (atOnce) {
        from = to = index
        fade = 0
      } else if (index !== to) {
        from = fade > 0.5 ? to : from
        to = index
        fade = 0.001
      }
    },

    get shown() {
      return to
    },

    size(w: number, h: number) {
      width = w
      height = h
    },

    step(seconds: number) {
      time += seconds
      // A spring, so that the layers settle with a little swing
      speed += ((state.openGoal - state.open) * 26 - speed * 8.5) * seconds
      state.open += speed * seconds
      if (fade > 0) {
        fade += seconds / 0.7
        if (fade >= 1) {
          from = to
          fade = 0
        }
      }
      state.pointer[0] = approach(
        state.pointer[0],
        state.pointerGoal[0],
        seconds,
        4
      )
      state.pointer[1] = approach(
        state.pointer[1],
        state.pointerGoal[1],
        seconds,
        4
      )
      state.day = approach(state.day, state.dayGoal, seconds, 6)
      state.light = state.light.map((light, i) =>
        approach(light, state.lightGoal[i] ?? 1, seconds, 8)
      )
    },

    draw(target?: Target) {
      if (!pages) return
      const w = target?.width ?? gfx.canvas.width
      const h = target?.height ?? gfx.canvas.height
      const buffer = gfx.sceneBuffer(target ? 'layers-door' : 'layers', w, h)
      gfx.drawTo(buffer)
      program
        .use()
        .set({
          uPages: pages,
          uCode: code,
          uRes: [width, height],
          uTarget: [width * state.target[0], height * state.target[1]],
          uDpr: w / width,
          uTime: time,
          uDay: state.day,
          uOpen: Math.max(0, state.open),
          uMix: smooth(fade),
          uOrbit: [azimuth(), elevation(), state.distance, state.focal],
          uPair: [from, to],
          uCalm: [calm[from] ?? 1, calm[to] ?? 1],
          uDetail: Math.log2(pageWidth / PAGE_WIDTH),
          uLight: state.light
        })
        .draw()
      gfx.postProcess(buffer, target, {
        glow: state.glow * (1 - state.day),
        time,
        exposure: 1.02,
        day: state.day,
        bottom: state.bottom,
        top: state.top * 0.85,
        page: mixColor(state.page, state.pageDay, state.day)
      })
    },

    /** Where a point of a layer is on the canvas. u and v run from 0 to 1. */
    project(layer: number, u: number, v: number): [number, number] {
      const sinA = Math.sin(azimuth())
      const cosA = Math.cos(azimuth())
      const sinE = Math.sin(elevation())
      const cosE = Math.cos(elevation())
      const gap = 0.004 + 0.281 * Math.max(0, state.open)
      const x = (u - 0.5) * 1.7778 - sinA * cosE * state.distance
      const y = (layer - 2) * gap - sinE * state.distance
      const z = v - 0.5 - cosA * cosE * state.distance
      const depth = -(x * sinA * cosE + y * sinE + z * cosA * cosE)
      const across = x * cosA - z * sinA
      const upwards = -x * sinA * sinE + y * cosE - z * cosA * sinE
      const scale = (state.focal * height) / depth
      return [
        width * state.target[0] + across * scale,
        height * state.target[1] - upwards * scale
      ]
    }
  }
}

/** Average light of a picture, 0 to 1 */
function brightness(picture: HTMLCanvasElement) {
  const size = 16
  const { context } = createSketch(size, size)
  context.drawImage(picture, 0, 0, size, size)
  const { data } = context.getImageData(0, 0, size, size)
  let sum = 0
  for (let i = 0; i < data.length; i += 4) {
    const grey =
      (data[i] ?? 0) * 0.3 +
      (data[i + 1] ?? 0) * 0.59 +
      (data[i + 2] ?? 0) * 0.11
    sum += (grey / 255) ** 2.2
  }
  return sum / (size * size)
}

/** Breaks a long line of code at a space and indents the rest */
function wrapCode(line: string, width: number) {
  const parts: string[] = []
  const indent = Math.min(10, line.length - line.trimStart().length) + 2
  let rest = line.trimEnd()
  while (rest.length > width) {
    const space = rest.lastIndexOf(' ', width)
    const cut = space < width / 2 ? width : space
    parts.push(rest.slice(0, cut))
    rest = ' '.repeat(indent) + rest.slice(cut).trimStart()
  }
  return [...parts, rest]
}

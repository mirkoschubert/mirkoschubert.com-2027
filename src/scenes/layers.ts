import type { Gfx, ImageStack, Target } from './gfx'
import { approach, createSketch, mixColor, smooth } from './scene'
import { layersFragment } from './shaders/layers'

export const LAYER_COUNT = 5
const PAGE_WIDTH = 1024
const PAGE_HEIGHT = 576
const CODE_WIDTH = 1536
const CODE_HEIGHT = 864
const CODE_LINE = 24
const CODE_COLUMN = 62

export type LayersScene = ReturnType<typeof createLayers>

/**
 * Development: a website, taken apart into its layers. The source code of this
 * scene at the bottom, then grid, blocks, lines and the finished page on top.
 */
export function createLayers(gfx: Gfx) {
  const program = gfx.createProgram(layersFragment)
  const code = gfx.createTexture()
  let pages: ImageStack | undefined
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

    setPages(images: ImageBitmap[]) {
      pages = gfx.createStack(PAGE_WIDTH, PAGE_HEIGHT, images.length)
      const { canvas, context } = createSketch(PAGE_WIDTH, PAGE_HEIGHT)
      context.imageSmoothingQuality = 'high'
      images.forEach((image, i) => {
        const scale = Math.max(
          PAGE_WIDTH / image.width,
          PAGE_HEIGHT / image.height
        )
        const w = image.width * scale
        context.drawImage(
          image,
          (PAGE_WIDTH - w) / 2,
          0,
          w,
          image.height * scale
        )
        pages?.put(i, canvas)
      })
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
      gfx.upload(code, canvas)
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

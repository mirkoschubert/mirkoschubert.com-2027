import type { Gfx, ShaderSource, Target } from './gfx'
import { approach, createSketch, mixColor } from './scene'
import { tickerFragment } from './shaders/ticker'

/** The atlas holds all texts, broken into rows of this size */
const ATLAS_WIDTH = 4096
const ROW_HEIGHT = 128
/** Pixels per diode, so that the letters have smooth edges. The shader knows it too. */
const PIXELS = 4
const MAX_ROWS = 10

export interface TickerRow {
  text: string
  /** Height above the street, and height of the row itself */
  bottom: number
  height: number
  /** Diodes from top to bottom */
  diodes: number
  /** Diodes per second, negative runs to the right */
  speed: number
  brightness: number
  /** Starts with the middle of its text at the corner of the building */
  centered?: boolean
}

interface Row extends TickerRow {
  /** First row in the atlas */
  atlasRow: number
  length: number
  current: number
  offset: number
}

export const tickerShaders: ShaderSource[] = [[tickerFragment]]

/** Journalism: night desk. LED tickers around the corner of a building. */
export function createTicker(gfx: Gfx) {
  const program = gfx.createProgram(tickerFragment)
  const atlas = gfx.createTexture()
  const rowData = new Float32Array(MAX_ROWS * 4)
  const lookData = new Float32Array(MAX_ROWS * 4)
  let rows: Row[] = []
  let atlasHeight = 1
  let width = 1
  let height = 1
  let time = 0

  const state = {
    color: [0.9, 0.955, 1],
    /** x, y, z, focal length */
    camera: [0, 0.5, 4.1, 1.16] as [number, number, number, number],
    /** How sharply both walls turn away from the corner */
    bend: [0.8, 0.8] as [number, number],
    target: [0.5, 0.66] as [number, number],
    /** Row that stands still, or all of them */
    held: undefined as number | 'all' | undefined,
    pointer: 0,
    pointerGoal: 0,
    day: 0,
    dayGoal: 0,
    glow: 0.55,
    bottom: 0.84,
    top: 1,
    page: [0.027, 0.029, 0.033],
    pageDay: [0.945, 0.945, 0.945]
  }

  return {
    state,

    setRows(given: TickerRow[], font: string) {
      const list = given.slice(0, MAX_ROWS)
      const prepare = (context: CanvasRenderingContext2D, diodes: number) => {
        context.font = `condensed 640 ${Math.round(diodes * 1.02 * PIXELS)}px ${font}`
        context.letterSpacing = `${PIXELS}px`
      }
      const { context: ruler } = createSketch(1, 1)
      const lengths = list.map(({ text, diodes }) => {
        prepare(ruler, diodes)
        return Math.ceil(ruler.measureText(text).width / PIXELS)
      })
      const starts = list.map(({ text, diodes, centered }, i) => {
        if (!centered) return i * 211
        prepare(ruler, diodes)
        return ruler.measureText(text.trim()).width / PIXELS / 2
      })
      const parts = lengths.map((length) =>
        Math.ceil((length * PIXELS) / ATLAS_WIDTH)
      )
      const total = parts.reduce((sum, count) => sum + count, 0)
      atlasHeight = Math.max(1, total) * ROW_HEIGHT

      const { canvas, context } = createSketch(ATLAS_WIDTH, atlasHeight)
      let atlasRow = 0
      rows = list.map((row, i) => {
        const first = atlasRow
        prepare(context, row.diodes)
        for (let part = 0; part < (parts[i] ?? 0); part++, atlasRow++) {
          const y = atlasRow * ROW_HEIGHT
          context.save()
          context.beginPath()
          context.rect(0, y, ATLAS_WIDTH, ROW_HEIGHT)
          context.clip()
          context.fillText(
            row.text,
            -part * ATLAS_WIDTH,
            y + Math.round(row.diodes * 0.82 * PIXELS)
          )
          context.restore()
        }
        return {
          ...row,
          atlasRow: first,
          length: lengths[i] || 1,
          current: row.speed,
          offset: starts[i] ?? 0
        }
      })
      gfx.upload(atlas, canvas, { mono: true })
    },

    size(w: number, h: number) {
      width = w
      height = h
    },

    /** Index of the row under the pointer */
    rowAt(x: number, y: number): number | undefined {
      const dx = (x - width * state.target[0]) / height
      const dy = -(y - height * state.target[1]) / height
      const dz = -state.camera[3]
      const ox = state.camera[0] + state.pointer * 0.5
      const [, oy, oz] = state.camera
      const hits = (
        [
          [-state.bend[0], -1],
          [state.bend[1], 1]
        ] as const
      )
        .map(([nx, side]) => ({
          t: -(ox * nx + oz) / (dx * nx + dz),
          side
        }))
        .filter(({ t, side }) => t > 0 && (ox + dx * t) * side >= 0)
        .map(({ t }) => t)
      if (!hits.length) return
      const at = oy + dy * Math.min(...hits)
      const index = rows.findIndex(
        (row) => at > row.bottom - 0.04 && at < row.bottom + row.height + 0.04
      )
      return index < 0 ? undefined : index
    },

    step(seconds: number) {
      time += seconds
      state.day = approach(state.day, state.dayGoal, seconds, 6)
      state.pointer = approach(state.pointer, state.pointerGoal, seconds, 4)
      rows.forEach((row, i) => {
        const goal = state.held === i || state.held === 'all' ? 0 : row.speed
        row.current = approach(row.current, goal, seconds, 5)
        row.offset += row.current * seconds
      })
    },

    draw(target?: Target) {
      const w = target?.width ?? gfx.canvas.width
      const h = target?.height ?? gfx.canvas.height
      const buffer = gfx.sceneBuffer(target ? 'ticker-door' : 'ticker', w, h)
      rows.forEach((row, i) => {
        const offset = ((row.offset % row.length) + row.length) % row.length
        rowData.set([row.bottom, row.height, row.atlasRow, offset], i * 4)
        lookData.set([row.length, row.brightness, row.diodes, 0], i * 4)
      })
      const [x, y, z, focal] = state.camera
      gfx.drawTo(buffer)
      program
        .use()
        .set({
          uAtlas: atlas,
          uAtlasSize: [ATLAS_WIDTH, atlasHeight],
          uRes: [width, height],
          uDpr: w / width,
          uTime: time,
          uDay: state.day,
          uRow: rowData,
          uRowLook: lookData,
          uCount: rows.length,
          uCamera: [x + state.pointer * 0.5, y, z, focal],
          uBend: state.bend,
          uColor: state.color,
          uTarget: [width * state.target[0], height * state.target[1]]
        })
        .draw()
      gfx.postProcess(buffer, target, {
        glow: state.glow * (1 - state.day),
        time,
        exposure: 1.15,
        day: state.day,
        bottom: state.bottom,
        top: state.top * 0.9,
        page: mixColor(state.page, state.pageDay, state.day)
      })
    }
  }
}

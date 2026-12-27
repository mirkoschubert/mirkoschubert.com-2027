import type { Gfx, Target } from './gfx'
import { approach, mixColor } from './scene'
import { hallFragment, hallVertex } from './shaders/hall'

/** As many as the shader has textures for */
export const MAX_DOORS = 8

/** Pixels the rooms move with the pointer, about the spare width of an open door */
const SWAY = 16

export interface Door {
  /** Edges in pixels */
  left: number
  right: number
  top: number
  brightness: number
}

/** Start page: a dark hall with the rooms as open doors. Each door shows the real room behind it. */
export function createHall(gfx: Gfx) {
  const program = gfx.createProgram(hallFragment, hallVertex)
  const nothing = gfx.createTexture([0, 0, 0, 255])
  const doorData = new Float32Array(MAX_DOORS * 4)
  let width = 1
  let height = 1
  let time = 0
  let rooms: Target[] = []

  const state = {
    /** Where wall and floor meet, in pixels */
    floor: 700,
    /** Size of the rooms in pixels */
    roomSize: [620, 560] as [number, number],
    /** Centre x, centre y, factor */
    zoom: [0, 0, 1] as [number, number, number],
    pointer: 0,
    pointerGoal: 0,
    day: 0,
    dayGoal: 0,
    glow: 0.32,
    bottom: 0.9,
    page: [0.016, 0.016, 0.018],
    pageDay: [0.9, 0.895, 0.885]
  }

  return {
    state,

    setRooms(targets: Target[]) {
      rooms = targets
    },

    size(w: number, h: number) {
      width = w
      height = h
    },

    step(seconds: number) {
      time += seconds
      state.day = approach(state.day, state.dayGoal, seconds, 6)
      state.pointer = approach(state.pointer, state.pointerGoal, seconds, 3)
    },

    draw(doors: Door[]) {
      const { width: w, height: h } = gfx.canvas
      const buffer = gfx.sceneBuffer('hall', w, h)
      doors.forEach((door, i) => {
        doorData.set([door.left, door.right, door.top, door.brightness], i * 4)
      })
      gfx.drawTo(buffer)
      program
        .use()
        .set({
          ...Object.fromEntries(
            Array.from({ length: MAX_DOORS }, (_, i) => [
              `uRoom${i}`,
              rooms[i] ?? nothing
            ])
          ),
          uDoor: doorData,
          uCount: doors.length,
          uRes: [width, height],
          uRoomSize: state.roomSize,
          uDpr: w / width,
          uFloor: state.floor,
          uTime: time,
          uDay: state.day,
          uSway: state.pointer * SWAY,
          uZoom: state.zoom,
          uEye: [width * 0.5 + state.pointer * 260, 330, 1500]
        })
        .draw()
      gfx.postProcess(buffer, undefined, {
        glow: state.glow * (1 - state.day),
        time,
        exposure: 1.12,
        day: state.day,
        bottom: state.bottom,
        page: mixColor(state.page, state.pageDay, state.day)
      })
    }
  }
}

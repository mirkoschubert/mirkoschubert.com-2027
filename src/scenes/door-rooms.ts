import { createScope, type Gfx, type ShaderSource, type Target } from './gfx'
import { createLamp, lampShaders } from './lamp'
import { createLayers, layersShaders } from './layers'
import { readNotes } from './notes'
import { createPiano, pianoShaders } from './piano'
import { configure, fontFamily, type Scene, wrapText } from './scene'
import { blankFragment } from './shaders/hall'
import { createTicker, tickerShaders } from './ticker'
import { createTray, trayShaders } from './tray'

/** What the rooms behind the doors show. Whatever is missing leaves its room blank. */
export interface DoorContent {
  /** Two finished websites */
  pages: ImageBitmap[]
  photo?: ImageBitmap
  /** Beginning of a story */
  story?: string
  headlines: string[]
  /** Keystrokes of a track, see notes.ts */
  notes: string
  /** Source code of the layers scene */
  code: string
}

export interface DoorRoom {
  target: Target
  readonly settled?: boolean
  /** "still" only lets it come to rest */
  step(seconds: number, still?: boolean): void
  render(): void
  /** Frees the memory on the graphics card */
  dispose(): void
}

interface Setup {
  gfx: Gfx
  width: number
  height: number
  ratio: number
  content: DoorContent
}

type RunningScene = Pick<Scene, 'draw'> & Pick<DoorRoom, 'step' | 'settled'>

/** The rooms were tuned at this height */
const TUNED_HEIGHT = 560
const PIANO_LOOP = 29

/** Rooms that have a scene, by their English address. Any other room is plain light. */
const builders: Record<string, (setup: Setup) => RunningScene | undefined> = {
  development({ gfx, width, height, content }) {
    if (!content.pages.length) return
    const scene = createLayers(gfx)
    scene.size(width, height)
    configure(scene.state, {
      target: [0.5, 0.49],
      elevation: 0.56,
      distance: 3.5,
      focal: 1.72,
      open: 1,
      bottom: 1,
      top: 0,
      glow: 0.5
    })
    scene.preparePages(content.pages.length)
    content.pages.forEach((page, i) => scene.setPage(i, page))
    scene.setCode(content.code, fontFamily('--font-roboto-mono'))
    let time = 0
    return {
      draw: scene.draw,
      step(seconds) {
        time += seconds
        scene.state.azimuth = -0.72 + Math.sin(time * 0.17) * 0.16
        scene.state.openGoal = 1 + Math.sin(time * 0.4) * 0.1
        if (time % 7 < seconds) {
          scene.show((scene.shown + 1) % content.pages.length)
        }
        scene.step(seconds)
      }
    }
  },

  /** The piano silently plays the latest track */
  music({ gfx, width, height, content }) {
    const scene = createPiano(gfx)
    scene.size(width, height)
    const colorA = [1, 0.52, 0.24]
    const colorB = [0.14, 0.62, 0.52]
    configure(scene.state, {
      eye: [12.5, 11.5, 11.5],
      lookAt: [22.5, 0.2, -3.6],
      focal: 1.75,
      target: [0.5, 0.58],
      lens: 0.08,
      bottom: 1,
      top: 0,
      colorA: [...colorA],
      colorB: [...colorB],
      colorAGoal: colorA,
      colorBGoal: colorB
    })
    const notes = readNotes(content.notes)
    let time = 1
    return {
      draw: scene.draw,
      get settled() {
        return scene.settled
      },
      step(seconds, still) {
        // Standing still it holds the notes it plays, until the keys are at rest
        if (!still) time = (time + seconds) % PIANO_LOOP
        scene.releaseAll()
        for (const { start, end, key } of notes) {
          if (start > time) break
          if (end > time) scene.press(key)
        }
        scene.step(seconds)
      }
    }
  },

  photography({ gfx, width, height, content: { photo } }) {
    if (!photo) return
    const scene = createTray(gfx)
    const scale = height / TUNED_HEIGHT
    scene.size(width, height)
    configure(scene.state, {
      scale: 0.62 * scale,
      lamp: [width * 0.5, height * 0.115, 74 * scale, 6 * scale],
      bottom: 1,
      top: 0
    })
    const half = height * 0.375
    scene.lay(
      photo,
      [width * 0.5, height * 0.565, (half * photo.width) / photo.height, half],
      -0.045,
      true
    )
    scene.finish()
    return {
      draw: scene.draw,
      step(seconds) {
        if (Math.random() < seconds * 0.5) {
          scene.state.drop = [
            width * (0.2 + 0.6 * Math.random()),
            height * (0.25 + 0.6 * Math.random()),
            5,
            -0.1
          ]
        }
        scene.step(seconds)
      }
    }
  },

  writing({ gfx, width, height, ratio, content: { story } }) {
    if (!story) return
    const scene = createLamp(gfx)
    const scale = height / TUNED_HEIGHT
    scene.size(width, height, ratio)
    configure(scene.state, {
      scale: 0.62 * scale,
      radius: 300,
      lampHeight: 84,
      on: 0.74,
      top: 0,
      page: [0.03, 0.026, 0.022],
      position: [width * 0.5, height * 0.64],
      goal: [width * 0.5, height * 0.64]
    })
    scene.setText((context) => {
      context.font = `500 ${76 * scale}px ${fontFamily('--font-literata')}`
      wrapText(context, story, width * 0.93).forEach((line, i) =>
        context.fillText(line, width * 0.035, (84 + i * 84) * scale)
      )
    })
    let time = 0
    return {
      draw: scene.draw,
      step(seconds) {
        time += seconds
        scene.state.goal = [
          width * (0.5 + 0.2 * Math.sin(time * 0.31)),
          height * (0.44 + 0.2 * Math.cos(time * 0.23))
        ]
        scene.step(seconds)
      }
    }
  },

  journalism({ gfx, width, height, content: { headlines } }) {
    if (!headlines.length) return
    const scene = createTicker(gfx)
    scene.size(width, height)
    configure(scene.state, {
      target: [0.5, 0.8],
      camera: [0, 0.5, 4.6, 1.42],
      bottom: 1,
      top: 0,
      glow: 0.22
    })
    // Bottom, height, diodes, speed, brightness
    const rows = [
      [1.1, 0.44, 24, 30, 1],
      [0.62, 0.28, 18, -24, 0.85],
      [1.74, 0.3, 20, -26, 0.8],
      [2.24, 0.24, 16, 20, 0.65],
      [0.26, 0.18, 14, 16, 0.6],
      [2.66, 0.22, 16, -18, 0.5],
      [3.04, 0.2, 14, 16, 0.42]
    ] as const
    scene.setRows(
      rows.map(([bottom, height, diodes, speed, brightness], i) => ({
        text: [0, 1]
          .map((n) => `${headlines[(i * 2 + n) % headlines.length]}   +++   `)
          .join(''),
        bottom,
        height,
        diodes,
        speed,
        brightness
      })),
      fontFamily('--font-roboto-flex')
    )
    return scene
  }
}

/** Everything the rooms need compiled */
export const doorShaders: ShaderSource[] = [
  ...layersShaders,
  ...pianoShaders,
  ...trayShaders,
  ...lampShaders,
  ...tickerShaders,
  [blankFragment]
]

/** A room without a scene of its own, or without anything to show in it */
function createBlank(gfx: Gfx): RunningScene {
  const program = gfx.createProgram(blankFragment)
  let time = 0
  return {
    step(seconds) {
      time += seconds
    },
    draw(target) {
      gfx.drawTo(target)
      program
        .use()
        .set({
          uSize: [
            target?.width ?? gfx.canvas.width,
            target?.height ?? gfx.canvas.height
          ],
          uTime: time
        })
        .draw()
    }
  }
}

/** The real rooms in small, drawn into textures for the doors of the hall */
export function createDoorRoom(room: string, setup: Setup): DoorRoom {
  const { width, height, ratio } = setup
  const gfx = createScope(setup.gfx)
  const scene = builders[room]?.({ ...setup, gfx }) ?? createBlank(gfx)
  const target = gfx.createTarget(
    Math.round(width * ratio),
    Math.round(height * ratio),
    { mipmaps: true }
  )
  return {
    target,
    get settled() {
      return scene.settled
    },
    step: scene.step,
    render() {
      scene.draw(target)
      target.generateMipmaps()
    },
    dispose: gfx.release
  }
}

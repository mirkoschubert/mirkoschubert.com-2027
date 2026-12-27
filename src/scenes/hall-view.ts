import { createDoorRoom, type DoorRoom } from './door-rooms'
import { createHall, type Door, MAX_DOORS } from './hall'
import { latestTrack } from './latest-track'
import { watchLight } from './light'
import { approach, fontFamily, loadFonts, loadImage, smooth } from './scene'
import { createStage } from './stage'

const OPEN_WIDTH = 2.3
const NARROW_WIDTH = 0.77
const MAX_ROOM_RATIO = 1.5
/** Seconds the way through a door takes */
const ENTER_TIME = 0.75
/** Gap between two doors on the phone, in pixels */
const PHONE_GAP = 18
const TAP_DISTANCE = 6

/** What the server knows about the rooms, pictures as addresses */
export interface HallSources {
  pages: string[]
  photo?: string
  story?: string
  headlines: string[]
  code: string
}

interface Options {
  canvas: HTMLCanvasElement
  /** English addresses of the rooms, in order */
  rooms: string[]
  /** The links below the doors, moved along with them */
  links: HTMLElement[]
  sources: HallSources
  /** The browser took the graphics away */
  onLost(): void
}

export type HallView = Awaited<ReturnType<typeof openHall>>

/** Runs the start page: doors that open under the pointer, or a row of doors to swipe on the phone. */
export async function openHall({
  canvas,
  rooms: names,
  links,
  sources,
  onLost
}: Options) {
  // A picture that does not load leaves its room blank, the others still open
  const picture = (url: string) => loadImage(url).catch(() => undefined)
  const [pages, photo] = await Promise.all([
    Promise.all(sources.pages.map(picture)),
    sources.photo ? picture(sources.photo) : undefined,
    loadFonts(
      `500 76px ${fontFamily('--font-literata')}`,
      `500 19px ${fontFamily('--font-roboto-mono')}`,
      `condensed 640 24px ${fontFamily('--font-roboto-flex')}`
    )
  ])
  const content = {
    ...sources,
    pages: pages.filter((page) => page !== undefined),
    photo,
    notes: latestTrack
  }
  const stage = createStage(canvas)
  const count = Math.min(names.length, MAX_DOORS)
  const doors = Array.from({ length: count }, () => ({
    share: 1,
    speed: 0,
    brightness: 1
  }))
  const middle = Math.floor((count - 1) / 2)
  let rooms: DoorRoom[] = []
  let builtFor: [number, number] = [0, 0]
  let rebuild: ReturnType<typeof setTimeout> | undefined
  let open: number | undefined
  let entering: number | undefined
  let way = 0
  let frame = 0
  // Phone: which door is in the middle
  let position = middle
  let positionGoal = middle
  let swipe: { startX: number; x: number; from: number } | undefined

  // From here on something can fail, then the context must not stay behind
  try {
    const hall = createHall(stage.gfx)
    const stopLight = watchLight((day) => {
      hall.state.dayGoal = day
      if (stage.still || !rooms.length) hall.state.day = day
      stage.wake()
    })

    /** Same measures as in Start.module.css */
    const layout = () => {
      const { width, height, phone } = stage
      if (phone) return { top: 156, floor: height - 78, edge: 0, gap: 0 }
      return {
        top: Math.round(Math.max(116, height * 0.145)),
        floor: Math.round(height - Math.max(196, height * 0.236)),
        edge: Math.max(20, Math.min(64, width * 0.0335)),
        gap: width * 0.0153
      }
    }
    const phoneDoor = () => stage.width * 0.72
    const allDoors = () => {
      const { edge, gap } = layout()
      return stage.width - 2 * edge - gap * (count - 1)
    }
    /** A room is as wide as its door can get */
    const roomSize = (): [number, number] => {
      const { top, floor } = layout()
      const width = stage.phone
        ? phoneDoor() * 1.12
        : ((allDoors() * OPEN_WIDTH) /
            (OPEN_WIDTH + NARROW_WIDTH * (count - 1))) *
          1.03
      return [width, floor - top]
    }

    function buildRooms() {
      const [width, height] = roomSize()
      rooms.forEach((room) => room.dispose())
      rooms = names.slice(0, count).map((name) =>
        createDoorRoom(name, {
          gfx: stage.gfx,
          width,
          height,
          ratio: Math.min(devicePixelRatio || 1, MAX_ROOM_RATIO),
          content
        })
      )
      rooms.forEach((room) => {
        // Let everything settle before anybody sees it
        for (let i = 0; i < 14; i++) room.step(0.05)
        room.render()
      })
      builtFor = [width, height]
      hall.setRooms(rooms.map(({ target }) => target))
    }

    function place(): Door[] {
      const { top, edge, gap } = layout()
      if (stage.phone) {
        const width = phoneDoor()
        return doors.map((_, i) => {
          const center = stage.width / 2 + (i - position) * (width + PHONE_GAP)
          return {
            left: center - width / 2,
            right: center + width / 2,
            top,
            brightness: Math.max(0.35, 1 - Math.abs(i - position) * 0.5)
          }
        })
      }
      const total = doors.reduce((sum, { share }) => sum + share, 0)
      let x = edge
      return doors.map(({ share, brightness }) => {
        const left = x
        const right = left + (allDoors() * share) / total
        x = right + gap
        return { left, right, top, brightness }
      })
    }

    /** Moves the picture towards the door and through it */
    function zoomInto(door: Door): [number, number, number] {
      const { width, height } = stage
      const { floor } = hall.state
      const x = (door.left + door.right) / 2
      const y = (floor + door.top) / 2
      const full =
        Math.max(
          width / (door.right - door.left),
          height / (floor - door.top)
        ) * 1.35
      const progress = smooth(way)
      const scale = 1 + (full - 1) * progress
      const shift = progress / Math.max(scale - 1, 0.0001)
      return [x + (x - width / 2) * shift, y + (y - height / 2) * shift, scale]
    }

    stage.start({
      size(width, height) {
        const { floor } = layout()
        hall.size(width, height)
        hall.state.floor = floor
        const [roomWidth, roomHeight] = roomSize()
        hall.state.roomSize = [roomWidth, roomHeight]
        clearTimeout(rebuild)
        if (!rooms.length) buildRooms()
        else if (
          Math.abs(roomWidth - builtFor[0]) > 60 ||
          Math.abs(roomHeight - builtFor[1]) > 40
        ) {
          // Until then the old pictures are stretched, that is hardly visible
          rebuild = setTimeout(() => {
            buildRooms()
            stage.wake()
          }, 250)
        }
      },

      step(seconds, still) {
        doors.forEach((door, i) => {
          const goal =
            open === undefined ? 1 : i === open ? OPEN_WIDTH : NARROW_WIDTH
          const bright = open === undefined ? 1 : i === open ? 1.12 : 0.5
          if (still) {
            door.share = goal
            door.speed = 0
            door.brightness = bright
            return
          }
          door.speed += ((goal - door.share) * 90 - door.speed * 17) * seconds
          door.share += door.speed * seconds
          door.brightness = approach(door.brightness, bright, seconds, 7)
        })
        position = still
          ? positionGoal
          : approach(position, positionGoal, seconds, 9)
        if (entering !== undefined) {
          way = Math.min(1, way + seconds / ENTER_TIME)
        }

        frame++
        rooms.forEach((room, i) => {
          if (still) {
            if (room.settled === false) room.render()
          } else if (i === open || (i + frame) % 2 === 0) {
            // The rooms take turns, only the open one moves in every frame
            room.step(i === open ? seconds : seconds * 2)
            room.render()
          }
        })
        hall.step(seconds)
        return true
      },

      unfinished: () => rooms.some(({ settled }) => settled === false),

      draw() {
        const placed = place()
        const entered = entering === undefined ? undefined : placed[entering]
        hall.state.zoom = entered ? zoomInto(entered) : [0, 0, 1]
        hall.draw(placed)
        links.forEach((link, i) => {
          const door = placed[i]
          if (stage.phone || !door) {
            link.style.left = link.style.width = ''
          } else {
            link.style.left = `${door.left}px`
            link.style.width = `${door.right - door.left}px`
          }
        })
      },

      lost: onLost
    })

    return {
      /** Opens a door, or closes all of them again */
      open(index?: number) {
        if (entering !== undefined) return
        if (!stage.phone) open = index
        else if (index !== undefined) positionGoal = index
        stage.wake()
      },

      /** Starts the way through a door. Returns its length in seconds, 0 if there is none. */
      enter(index: number) {
        if (stage.still || stage.phone) return 0
        open = entering = index
        way = 0
        stage.wake()
        return ENTER_TIME
      },

      pointerDown({ clientX }: PointerEvent) {
        if (!stage.phone) return
        swipe = { startX: clientX, x: clientX, from: positionGoal }
      },

      pointerMove(event: PointerEvent) {
        if (!stage.phone) {
          hall.state.pointerGoal = stage.locate(event)[0] / stage.width - 0.5
        }
        if (!swipe) return
        swipe.x = event.clientX
        const moved = (swipe.x - swipe.startX) / (phoneDoor() + PHONE_GAP)
        positionGoal = Math.max(-0.3, Math.min(count - 0.7, swipe.from - moved))
        stage.wake()
      },

      /** Ends a swipe. Returns the door if it was only a tap on it. */
      pointerUp(event: PointerEvent): number | undefined {
        if (!swipe) return
        const tapped = Math.abs(swipe.x - swipe.startX) < TAP_DISTANCE
        swipe = undefined
        positionGoal = Math.max(
          0,
          Math.min(count - 1, Math.round(positionGoal))
        )
        stage.wake()
        if (tapped && event.type === 'pointerup') return positionGoal
      },

      dispose() {
        clearTimeout(rebuild)
        stopLight()
        stage.dispose()
        links.forEach((link) => {
          link.style.left = link.style.width = ''
        })
      }
    }
  } catch (error) {
    stage.dispose()
    throw error
  }
}

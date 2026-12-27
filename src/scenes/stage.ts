import { createGfx, type Gfx } from './gfx'

const PHONE = 860
/** Untouched, a scene runs this long. Any movement on the page keeps it going for longer. */
const FIRST_RUN = 10_000
const AFTER_MOVEMENT = 45_000
/** Small canvases may be as sharp as the screen, large ones have to stay affordable */
const MAX_PIXELS = 4_000_000
const MAX_RATIO = 2.5
const MIN_QUALITY = 0.6
/**
 * Seconds per frame from which a device counts as too slow. Has to be above
 * 1/30: phones and laptops that save power stop there, whatever the resolution.
 */
const TOO_SLOW = 0.036

export interface StageHandlers {
  size(width: number, height: number, ratio: number): void
  /** Returns whether there is anything left to move */
  step(seconds: number, still: boolean): boolean
  draw(): void
  /** Whether a still picture needs more frames before it is finished */
  unfinished?(): boolean
  /** The browser took the WebGL context away */
  lost?(): void
}

export interface Stage {
  gfx: Gfx
  /** The visitor prefers reduced motion */
  readonly still: boolean
  readonly phone: boolean
  readonly width: number
  readonly height: number
  start(handlers: StageHandlers): void
  /** Something changed, keep running for a while */
  wake(): void
  /** Position of the pointer on the canvas */
  locate(event: { clientX: number; clientY: number }): [number, number]
  dispose(): void
}

/** Connects a canvas to a scene: size, visibility, clock, and rest when nobody is looking. */
export function createStage(
  canvas: HTMLCanvasElement,
  maxRatio = MAX_RATIO
): Stage {
  const gfx = createGfx(canvas)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let handlers: StageHandlers | undefined
  let request = 0
  let last = 0
  let visible = true
  let runFor = FIRST_RUN
  let wokenAt = performance.now()
  let quality = 1
  let average = 0.016
  let frames = 0
  let width = 0
  let height = 0

  function measure() {
    if (!handlers || !canvas.clientWidth || !canvas.clientHeight) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    const ratio =
      Math.min(
        devicePixelRatio || 1,
        maxRatio,
        Math.sqrt(MAX_PIXELS / (width * height))
      ) * quality
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    handlers.size(width, height, ratio)
    handlers.draw()
    request ||= requestFrame()
  }

  const requestFrame = () => {
    if (!width || !visible) return 0
    last = performance.now() - 16
    return requestAnimationFrame(tick)
  }

  /** Lowers the resolution if the device cannot keep up */
  function watchSpeed(elapsed: number) {
    if (elapsed >= 0.25) return
    average += (elapsed - average) * 0.08
    if (++frames > 40 && average > TOO_SLOW && quality > MIN_QUALITY) {
      quality *= 0.8
      average = 0.016
      frames = 0
      measure()
    }
  }

  function tick(now: number) {
    request = 0
    if (!handlers) return
    const elapsed = (now - last) / 1000
    last = now
    watchSpeed(elapsed)
    const still = reducedMotion.matches
    const moving = handlers.step(Math.min(0.04, Math.max(0, elapsed)), still)
    handlers.draw()
    const goOn = still ? handlers.unfinished?.() : moving
    if (visible && goOn && now - wokenAt < runFor && !request) {
      request = requestAnimationFrame(tick)
    }
  }

  function wake() {
    wokenAt = performance.now()
    request ||= requestFrame()
  }

  const onMovement = () => {
    runFor = AFTER_MOVEMENT
    if (visible) wake()
  }
  const onLost = (event: Event) => {
    event.preventDefault()
    handlers?.lost?.()
  }

  const resizeObserver = new ResizeObserver(measure)
  const visibility = new IntersectionObserver(([entry]) => {
    const wasVisible = visible
    visible = entry?.isIntersecting ?? true
    if (!visible) return
    if (!wasVisible && quality < 1) {
      quality = 1
      average = 0.016
      frames = 0
      measure()
    }
    wake()
  })
  const movements = ['pointermove', 'touchstart', 'scroll'] as const

  return {
    gfx,
    get still() {
      return reducedMotion.matches
    },
    get phone() {
      return innerWidth <= PHONE
    },
    get width() {
      return width
    },
    get height() {
      return height
    },
    start(given) {
      handlers = given
      canvas.addEventListener('webglcontextlost', onLost)
      reducedMotion.addEventListener('change', wake)
      movements.forEach((name) =>
        addEventListener(name, onMovement, { passive: true, capture: true })
      )
      resizeObserver.observe(canvas)
      visibility.observe(canvas)
      measure()
    },
    wake,
    locate({ clientX, clientY }) {
      const box = canvas.getBoundingClientRect()
      return [clientX - box.left, clientY - box.top]
    },
    dispose() {
      handlers = undefined
      cancelAnimationFrame(request)
      resizeObserver.disconnect()
      visibility.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      reducedMotion.removeEventListener('change', wake)
      movements.forEach((name) =>
        removeEventListener(name, onMovement, { capture: true })
      )
      gfx.dispose()
    }
  }
}

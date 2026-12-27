/** Pixels the pointer may move before a click becomes a pull */
const CLICK_RANGE = 5
const MAX_SPEED = 2600
const DEGREES = 180 / Math.PI

/** At rest the sheets hang a little crooked, in degrees */
const crooked = (i: number) => (i % 2 ? 0.5 : -0.6)

/**
 * Brings the line to life: sheets swing when it moves, and a mouse can pull it.
 * Touch and trackpads scroll it as they scroll anything else.
 */
export function createLine(
  track: HTMLElement,
  sheets: HTMLElement[],
  wire: SVGPathElement
) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const swings = sheets.map(() => ({ angle: 0, speed: 0 }))
  const leaving = new AbortController()
  const { signal } = leaving
  let request = 0
  let last = 0
  let scrolled = track.scrollLeft
  /** Speed the line runs on with after a pull, in pixels per second */
  let run = 0
  let pull:
    | { from: number; start: number; x: number; at: number; speed: number }
    | undefined
  let pulled = false

  function stretch() {
    const points = sheets.map(
      (sheet) =>
        `L${sheet.offsetLeft + sheet.offsetWidth / 2} ${sheet.offsetTop - 2}`
    )
    wire.setAttribute('d', `M-4 26${points.join('')}L${track.scrollWidth} 26`)
  }

  function move(now: number) {
    const seconds = Math.min(0.033, (now - last) / 1000)
    last = now
    let unrest = 0
    swings.forEach((swing, i) => {
      swing.speed += (-swing.angle * 46 - swing.speed * 1.5) * seconds
      swing.angle += swing.speed * seconds
      unrest += Math.abs(swing.angle) + Math.abs(swing.speed) * 0.1
      const sheet = sheets[i]
      if (sheet) {
        sheet.style.rotate = `${(swing.angle * DEGREES + crooked(i)).toFixed(2)}deg`
      }
    })
    if (run && !pull) {
      track.scrollLeft -= run * seconds
      run *= Math.exp(-seconds * 3)
      if (Math.abs(run) < 12) run = 0
    }
    request = unrest > 0.012 || run ? requestAnimationFrame(move) : 0
  }

  function swing() {
    if (request || still) return
    last = performance.now()
    request = requestAnimationFrame(move)
  }

  function letGo() {
    if (!pull) return
    if (pulled && !still) {
      run = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, pull.speed))
      swing()
    }
    pull = undefined
    // The click follows right away. If there is none, the next one counts again.
    setTimeout(() => (pulled = false))
    delete track.dataset.pulled
  }

  track.addEventListener(
    'scroll',
    () => {
      const way = Math.max(
        -1.2,
        Math.min(1.2, (track.scrollLeft - scrolled) * 0.01)
      )
      scrolled = track.scrollLeft
      swings.forEach((item, i) => {
        item.speed += way * (0.8 + 0.3 * Math.sin(i * 1.7))
      })
      swing()
    },
    { signal, passive: true }
  )
  track.addEventListener(
    'pointerdown',
    ({ pointerType, button, clientX }) => {
      pulled = false
      if (pointerType !== 'mouse' || button) return
      run = 0
      pull = {
        from: clientX,
        start: track.scrollLeft,
        x: clientX,
        at: performance.now(),
        speed: 0
      }
    },
    { signal }
  )
  track.addEventListener(
    'pointermove',
    ({ clientX }) => {
      if (!pull) return
      const way = clientX - pull.from
      if (Math.abs(way) > CLICK_RANGE) pulled = true
      if (!pulled) return
      track.dataset.pulled = ''
      track.scrollLeft = pull.start - way
      const now = performance.now()
      const seconds = Math.max(0.008, (now - pull.at) / 1000)
      pull.speed = pull.speed * 0.6 + ((clientX - pull.x) / seconds) * 0.4
      pull.x = clientX
      pull.at = now
    },
    { signal }
  )
  for (const name of ['pointerup', 'pointerleave', 'pointercancel'] as const) {
    track.addEventListener(name, letGo, { signal })
  }
  // The click after a pull is not meant for the photo
  track.addEventListener(
    'click',
    (event) => {
      if (!pulled) return
      pulled = false
      event.stopPropagation()
      event.preventDefault()
    },
    { signal, capture: true }
  )

  const resizing = new ResizeObserver(stretch)
  resizing.observe(track)
  stretch()
  swings.forEach((item, i) => {
    item.speed = i % 2 ? -0.5 : 0.5
  })
  swing()

  return {
    /** Lets one sheet swing, as if it had just been hung up */
    nudge(i: number) {
      const item = swings[i]
      if (item) item.speed = 1.6
      swing()
    },
    dispose() {
      leaving.abort()
      resizing.disconnect()
      cancelAnimationFrame(request)
    }
  }
}

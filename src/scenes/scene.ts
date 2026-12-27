import type { Target } from './gfx'

/** What the stage and the doors expect of every room */
export interface Scene {
  size(width: number, height: number, ratio: number): void
  /** Moves on by some seconds */
  step(seconds: number): void
  /** Draws into the target, or onto the canvas */
  draw(target?: Target): void
  /** Set by scenes that gather light over many frames: whether the picture is finished */
  readonly settled?: boolean
}

/** Lets the browser draw and answer the visitor before the next piece of work */
export const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve))
  })

/** Counts finished steps and reports the share of all */
export function createProgress(steps: number, report: (share: number) => void) {
  let finished = 0
  return () => report(Math.min(1, ++finished / steps))
}

/** Changes some settings of a scene */
export const configure = <State extends object>(
  state: State,
  values: Partial<State>
) => Object.assign(state, values)

/** Moves a value towards its goal, equally fast at any frame rate */
export const approach = (
  value: number,
  goal: number,
  seconds: number,
  rate: number
) => value + (goal - value) * (1 - Math.exp(-seconds * rate))

export const mixColor = (
  from: readonly number[],
  to: readonly number[],
  amount: number
) => from.map((value, i) => value + ((to[i] ?? value) - value) * amount)

export const smooth = (x: number) => x * x * (3 - 2 * x)

/**
 * Name of a font as next/font registered it, for text on a canvas.
 * Takes the custom property set in app/fonts.ts.
 */
export const fontFamily = (property: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(property).trim()

/** Text on a canvas does not wait for its font. A missing font is no reason to stop. */
export const loadFonts = (...fonts: string[]) =>
  Promise.allSettled(fonts.map((font) => document.fonts.load(font, 'Aäßg')))

export async function loadImage(url: string, options?: ImageBitmapOptions) {
  // Named here, because fetch alone does not tell the image optimizer what it can show
  const response = await fetch(url, { headers: { Accept: 'image/webp,*/*' } })
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return createImageBitmap(await response.blob(), options)
}

/** Context for drawing text and pictures that become textures */
export function createSketch(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No 2D canvas available')
  context.fillStyle = '#000'
  context.fillRect(0, 0, width, height)
  context.fillStyle = '#fff'
  return { canvas, context }
}

/** Breaks a text into lines of the given width */
export function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  width: number
) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (line && context.measureText(longer).width > width) {
      lines.push(line)
      line = word
    } else line = longer
  }
  if (line) lines.push(line)
  return lines
}

/** The same, but with lines of about the same length. Keeps line breaks. */
export function balanceText(
  context: CanvasRenderingContext2D,
  text: string,
  width: number
) {
  return text.split('\n').flatMap((line) => balanceLine(context, line, width))
}

function balanceLine(
  context: CanvasRenderingContext2D,
  text: string,
  width: number
) {
  let lines = wrapText(context, text, width)
  const count = lines.length
  for (let narrower = width - 8; narrower > width * 0.4; narrower -= 8) {
    const attempt = wrapText(context, text, narrower)
    if (attempt.length > count) break
    lines = attempt
  }
  return lines
}

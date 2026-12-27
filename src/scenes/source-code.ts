import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/** As much as fits on the lowest layer */
const LINES = 70

/**
 * The code of the layers scene, for its own lowest layer. Read on the server
 * from the real file, because the code in the browser is minified.
 */
export async function layersSource() {
  const code = await readFile(
    join(process.cwd(), 'src/scenes/layers.ts'),
    'utf8'
  )
  const lines = code.split('\n')
  const start = lines.findIndex((line) => line.startsWith('/**'))
  return lines.slice(start, start + LINES).join('\n')
}

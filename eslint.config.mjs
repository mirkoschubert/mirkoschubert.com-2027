import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  // docs/entwurf is a read-only copy of the design, studio is a package of its own
  globalIgnores(['.next/**', 'next-env.d.ts', 'docs/**', 'studio/**'])
])

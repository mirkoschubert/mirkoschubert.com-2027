import { defineCliConfig } from 'sanity/cli'
import { dataset, projectId } from './src/sanity/project'

// No studioHost on purpose: the Studio is part of the website at /studio
export default defineCliConfig({
  api: { projectId, dataset },
  typegen: {
    path: './src/sanity/queries.ts',
    schema: './node_modules/.cache/sanity/schema.json',
    generates: './src/sanity/types.generated.ts'
  }
})

const id = process.env.PUBLIC_SANITY_PROJECT_ID
if (!id) throw new Error('PUBLIC_SANITY_PROJECT_ID is not set')

export const projectId = id
export const dataset = 'production'

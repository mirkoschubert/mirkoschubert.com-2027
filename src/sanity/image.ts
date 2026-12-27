import {
  createImageUrlBuilder,
  type SanityImageSource
} from '@sanity/image-url'
import { dataset, projectId } from './project'

const builder = createImageUrlBuilder({ projectId, dataset })

/**
 * Source for next/image, cropped as set in the Studio. The browser never loads
 * it from Sanity: next/image fetches and resizes it on our own server.
 */
export const imageSource = (image: SanityImageSource, maxWidth = 2400) =>
  builder.image(image).width(maxWidth).fit('max').quality(90).url()

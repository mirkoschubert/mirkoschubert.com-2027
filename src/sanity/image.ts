import { getImageProps } from 'next/image'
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

/**
 * Address of a picture for a scene. Scenes load their pictures themselves and
 * have to go through our own server as well.
 */
export function sceneImage(image: SanityImageSource, width: 1080 | 1920) {
  // getImageProps returns the size for sharp screens, twice the width it is given
  const half = width / 2
  return getImageProps({
    src: imageSource(image),
    alt: '',
    width: half,
    height: half
  }).props.src
}

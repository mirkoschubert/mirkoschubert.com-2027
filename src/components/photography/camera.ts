interface Settings {
  lens?: string | null
  aperture?: string | null
  shutter?: string | null
  iso?: number | null
}

/** How a photo was taken, like "50 mm, f/3.2, 1/1600 s, ISO 400" */
export function describeSettings(
  { lens, aperture, shutter, iso }: Settings,
  decimalComma: boolean
) {
  // Numbers and their units stay on one line
  const focal = lens?.match(/(\d+(?:-\d+)?) ?mm/)?.[1]
  return [
    focal && `${focal}\u00a0mm`,
    decimalComma ? aperture?.replace('.', ',') : aperture,
    shutter && `${shutter}\u00a0s`,
    iso && `ISO\u00a0${iso}`
  ]
    .filter(Boolean)
    .join(', ')
}

interface Crop {
  left?: number
  right?: number
  top?: number
  bottom?: number
}

/** Width divided by height, after the crop set in the Studio */
export function shapeOf(
  size: { width?: number | null; height?: number | null } | null | undefined,
  crop: Crop | null | undefined
) {
  if (!size?.width || !size.height) return 1.5
  const { left = 0, right = 0, top = 0, bottom = 0 } = crop ?? {}
  return (size.width * (1 - left - right)) / (size.height * (1 - top - bottom))
}

import { useEffect, useRef, useCallback } from 'react'
import { type ObjectInputProps, set } from 'sanity'
import exifr from 'exifr'

function formatShutter(v: number): string {
  if (v >= 1) return `${v}s`
  return `1/${Math.round(1 / v)}`
}

function formatAperture(v: number): string {
  return `f/${v.toFixed(1).replace(/\.0$/, '')}`
}

function formatExifDate(v: unknown): string {
  const d = v instanceof Date ? v : new Date(v as string)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

/** The form of a photo. Fills in camera, lens, settings and date from the file. */
export function PhotoInput(props: ObjectInputProps) {
  const { onChange, renderDefault } = props
  const containerRef = useRef<HTMLDivElement>(null)

  const handleFile = useCallback(
    async (file: File) => {
      try {
        const raw = (await exifr.parse(file, {
          pick: [
            'Make',
            'Model',
            'LensModel',
            'ISO',
            'ExposureTime',
            'FNumber',
            'DateTimeOriginal'
          ]
        })) as Record<string, unknown> | null

        if (!raw) return

        const updates: Record<string, unknown> = {}
        // Some models already start with the make, "Canon EOS 600D" for example
        const make = String(raw.Make ?? '').trim()
        const model = String(raw.Model ?? '').trim()
        const camera = model.startsWith(make)
          ? model
          : `${make} ${model}`.trim()
        if (camera) updates.camera = camera
        if (raw.LensModel) updates.lens = String(raw.LensModel)
        if (raw.ISO != null) updates.iso = Number(raw.ISO)
        if (raw.ExposureTime != null)
          updates.shutter = formatShutter(raw.ExposureTime as number)
        if (raw.FNumber != null)
          updates.aperture = formatAperture(raw.FNumber as number)
        if (raw.DateTimeOriginal)
          updates.date = formatExifDate(raw.DateTimeOriginal)

        onChange(
          Object.entries(updates).map(([field, value]) => set(value, [field]))
        )
      } catch (err) {
        console.error('[PhotoInput] EXIF parse error:', err)
      }
    },
    [onChange]
  )

  // Intercept file selection from Sanity's own upload input
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    function onCapture(e: Event) {
      const input = e.target as HTMLInputElement
      if (input.tagName !== 'INPUT' || input.type !== 'file') return
      const file = input.files?.[0]
      if (file) handleFile(file)
    }

    container.addEventListener('change', onCapture, { capture: true })
    return () =>
      container.removeEventListener('change', onCapture, { capture: true })
  }, [handleFile])

  return <div ref={containerRef}>{renderDefault(props)}</div>
}

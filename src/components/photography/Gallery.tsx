'use client'

import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useRef,
  useState
} from 'react'
import { createLine } from './line'
import type { Photo } from './load-photos'
import { Printed } from './Printed'
import styles from './Gallery.module.css'

/** The line shows the latest photos, the contact sheet all of them */
const ON_THE_LINE = 12
const FRAMES = 6
const FRAMES_PHONE = 3

interface Texts {
  line: string
  lineHint: string
  sheet: string
  sheetHint: string
  photo: string
  photos: string
  undated: string
  takenWith: string
  close: string
}

interface Props {
  photos: Photo[]
  texts: Texts
}

const labelOf = ({ title, date }: Photo) =>
  [title.value, date].filter(Boolean).join(', ')

/** Prints on a line, a contact sheet with every photo, and one of them up close */
export function Gallery({ photos, texts }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const wire = useRef<SVGPathElement>(null)
  const sheets = useRef<(HTMLButtonElement | null)[]>([])
  const line = useRef<ReturnType<typeof createLine>>(undefined)
  const [taken, setTaken] = useState<Photo>()
  const hanging = photos.slice(0, ON_THE_LINE)

  useEffect(() => {
    if (!track.current || !wire.current) return
    const created = createLine(
      track.current,
      sheets.current.filter((sheet) => sheet !== null),
      wire.current
    )
    line.current = created
    return () => {
      line.current = undefined
      created.dispose()
    }
  }, [hanging.length])

  const take = (photo: Photo) => {
    setTaken(photo)
    dialog.current?.showModal()
  }

  return (
    <div className={styles.gallery}>
      <section className={styles.line} aria-labelledby="line">
        <div className={styles.head}>
          <h2 id="line">{texts.line}</h2>
          <p data-scripted>{texts.lineHint}</p>
        </div>
        <div ref={track} className={styles.track}>
          <div className={styles.sheets}>
            <svg aria-hidden="true">
              <path ref={wire} />
            </svg>
            {hanging.map((photo, i) => {
              const { id, src, shape } = photo
              // Tall photos may be larger, the others differ a little
              const size = shape < 1 ? 1.32 : 1 + 0.06 * Math.sin(i * 2.4)
              const sag = Math.sin((Math.PI * (i + 0.5)) / hanging.length)
              return (
                <button
                  key={id}
                  ref={(sheet) => {
                    sheets.current[i] = sheet
                  }}
                  type="button"
                  className={styles.sheet}
                  style={
                    {
                      '--shape': shape,
                      '--size': size.toFixed(3),
                      '--sag': sag.toFixed(3)
                    } as CSSProperties
                  }
                  aria-label={labelOf(photo)}
                  onClick={() => take(photo)}
                >
                  <span className={styles.peg} />
                  <Printed src={src} sizes="(max-width: 860px) 320px, 610px" />
                </button>
              )
            })}
          </div>
        </div>
      </section>
      <section className={styles.contact} aria-labelledby="sheet">
        <div className={styles.head}>
          <h2 id="sheet">{texts.sheet}</h2>
          <p>{texts.sheetHint}</p>
        </div>
        <ContactSheet photos={photos} texts={texts} onTake={take} />
      </section>
      {/* The browser keeps the focus inside, closes on Escape and gives the focus back */}
      <dialog
        ref={dialog}
        className={styles.viewer}
        aria-labelledby="taken"
        onClose={() => {
          if (taken) line.current?.nudge(hanging.indexOf(taken))
        }}
      >
        {taken && (
          <>
            <figure style={{ '--shape': taken.shape } as CSSProperties}>
              <Printed
                key={taken.id}
                src={taken.src}
                alt={taken.title.value}
                sizes="(max-width: 860px) 100vw, 66vw"
                colored
              />
            </figure>
            <div>
              <h2 id="taken" lang={taken.title.lang}>
                {taken.title.value}
              </h2>
              <p>
                {[
                  taken.date,
                  taken.settings && `${texts.takenWith} ${taken.settings}`
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <button type="button" onClick={() => dialog.current?.close()}>
                {texts.close}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  )
}

/** Moves the loupe to a point in the window */
function moveLoupe(sheet: HTMLElement, x: number, y: number) {
  const box = sheet.getBoundingClientRect()
  const share = (value: number, size: number) =>
    `${Math.max(0, Math.min(100, (value / size) * 100)).toFixed(2)}%`
  sheet.style.setProperty('--loupe-x', share(x - box.left, box.width))
  sheet.style.setProperty('--loupe-y', share(y - box.top, box.height))
  sheet.dataset.loupe = ''
}

function moveLoupeTo(sheet: HTMLElement, frame: Element) {
  const { left, top, width, height } = frame.getBoundingClientRect()
  // The caption below the photo does not count
  moveLoupe(sheet, left + width / 2, top + height * 0.42)
}

function ContactSheet({
  photos,
  texts,
  onTake
}: {
  photos: Photo[]
  texts: Texts
  onTake: (photo: Photo) => void
}) {
  const sheet = useRef<HTMLDivElement>(null)

  const follow = ({ clientX, clientY, currentTarget }: PointerEvent) =>
    moveLoupe(currentTarget as HTMLElement, clientX, clientY)

  // To begin with the loupe lies on a photo in the middle of the sheet
  useEffect(() => {
    const frames = sheet.current?.querySelectorAll('button')
    const middle = frames?.[Math.floor(frames.length / 2)]
    if (sheet.current && middle) moveLoupeTo(sheet.current, middle)
  }, [])

  return (
    <div
      ref={sheet}
      className={styles.film}
      onPointerMove={follow}
      onPointerDown={follow}
    >
      <Strips
        photos={photos}
        texts={texts}
        onTake={onTake}
        onFocus={(frame) => sheet.current && moveLoupeTo(sheet.current, frame)}
      />
      <div className={styles.loupe} aria-hidden="true">
        <div>
          <Strips photos={photos} texts={texts} />
        </div>
      </div>
      <div className={styles.ring} aria-hidden="true" />
    </div>
  )
}

/** One strip of film per year. Without handlers it is only a picture, for the loupe. */
function Strips({
  photos,
  texts,
  onTake,
  onFocus
}: {
  photos: Photo[]
  texts: Texts
  onTake?: (photo: Photo) => void
  onFocus?: (frame: Element) => void
}) {
  const years = new Map<string, Photo[]>()
  for (const photo of photos) {
    const year = photo.year ?? texts.undated
    years.set(year, [...(years.get(year) ?? []), photo])
  }

  return Array.from(years, ([year, taken]) => {
    const filled = (perRow: number) => Math.ceil(taken.length / perRow) * perRow
    return (
      <div key={year} className={styles.strip}>
        <div className={styles.edge}>
          <span>{year}</span>
          <span>
            {taken.length} {taken.length === 1 ? texts.photo : texts.photos}
          </span>
        </div>
        <div className={styles.frames}>
          {taken.map((photo) => {
            const content = (
              <>
                <span
                  className={`${styles.frame} ${photo.shape < 1 ? styles.tall : ''}`}
                >
                  <Printed
                    src={photo.src}
                    sizes={
                      onTake
                        ? '(max-width: 860px) 33vw, 16vw'
                        : '(max-width: 860px) 66vw, 33vw'
                    }
                    colored={!onTake}
                  />
                </span>
                <span className={styles.caption} lang={photo.title.lang}>
                  {photo.title.value}
                </span>
              </>
            )
            return onTake ? (
              <button
                key={photo.id}
                type="button"
                aria-label={labelOf(photo)}
                onClick={() => onTake(photo)}
                onFocus={(event) => onFocus?.(event.currentTarget)}
              >
                {content}
              </button>
            ) : (
              <span key={photo.id}>{content}</span>
            )
          })}
          {Array.from({ length: filled(FRAMES) - taken.length }, (_, i) => (
            <span
              key={i}
              className={
                taken.length + i >= filled(FRAMES_PHONE)
                  ? styles.spare
                  : undefined
              }
            >
              <span className={`${styles.frame} ${styles.blank}`} />
            </span>
          ))}
        </div>
      </div>
    )
  })
}

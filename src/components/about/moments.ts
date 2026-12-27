/** Years between two labels on the scale */
const LABEL_EVERY = 5

/** A day as a point in time, like 2012.5 for the middle of 2012 */
export function momentOf(date: string) {
  const day = new Date(date)
  const year = day.getUTCFullYear()
  const start = Date.UTC(year, 0)
  return year + (day.getTime() - start) / (Date.UTC(year + 1, 0) - start)
}

/** Entries that only know their year are spread evenly across it, in their order */
export function spreadOverYears<Entry extends { year: number }>(
  entries: Entry[]
): (Entry & { moment: number })[] {
  const perYear = Map.groupBy(entries, ({ year }) => year)
  return entries.map((entry) => {
    const sameYear = perYear.get(entry.year) ?? [entry]
    const place = (sameYear.indexOf(entry) + 0.5) / sameYear.length
    return { ...entry, moment: entry.year + place }
  })
}

/** Turns moments into percent of the scale, and says where the years belong */
export function createScale(from: number, to: number) {
  const place = (moment: number) =>
    Math.min(100, Math.max(0, ((moment - from) / (to - from)) * 100))
  const labels: { year: number; place: number }[] = []
  const first = Math.ceil(from / LABEL_EVERY) * LABEL_EVERY
  for (let year = first; year < to; year += LABEL_EVERY) {
    labels.push({ year, place: place(year) })
  }
  return { place, labels }
}

/** The entry next to a place on the scale, unless all are further away than the reach */
export function nearest<Entry extends { place: number }>(
  entries: Entry[],
  place: number,
  reach: number
) {
  let best: Entry | undefined
  let distance = reach
  for (const entry of entries) {
    const away = Math.abs(entry.place - place)
    if (away > distance) continue
    distance = away
    best = entry
  }
  return best
}

export interface Note {
  /** Seconds */
  start: number
  end: number
  /** 0 to 87 */
  key: number
}

/** Printable ASCII without the characters that are awkward in a string */
const alphabet = Array.from({ length: 95 }, (_, i) =>
  String.fromCharCode(32 + i)
)
  .filter((char) => !'"\\{}<`$'.includes(char))
  .join('')
/** This digit means: add it and read on */
const CARRY = 87
const PER_SECOND = 50

/**
 * Unpacks the keystrokes of a track. Every note is written as the distance to
 * the one before, its length and its key.
 */
export function readNotes(packed: string): Note[] {
  const digits = Array.from(packed, (char) => alphabet.indexOf(char))
  const notes: Note[] = []
  let at = 0
  let i = 0
  const read = () => digits[i++] ?? 0
  while (i < digits.length) {
    let step = read()
    while (step === CARRY) {
      at += CARRY
      step = read()
    }
    at += step
    const start = at / PER_SECOND
    notes.push({ start, end: (at + read()) / PER_SECOND, key: read() })
  }
  return notes
}

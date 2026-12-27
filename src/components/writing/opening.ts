/** Characters: shorter beginnings take the next sentence, longer ones stop at a comma */
const SHORTEST = 40
const LONGEST = 95
const LONGEST_PART = 75

/** The first words of a text, enough to make curious. Poems keep their line break. */
export function openingOf(text: string, isPoem: boolean) {
  if (isPoem) {
    return text.split('\n').slice(0, 2).join('\n').replace(/,$/, '')
  }

  const paragraph = text.split('\n')[0] ?? ''
  const sentences = paragraph.match(/.+?[.!?]+["”“]?(?=\s|$)/g) ?? [paragraph]
  let opening = ''
  for (const sentence of sentences) {
    opening += sentence
    if (opening.length >= SHORTEST) break
  }
  if (opening.length <= LONGEST) return opening.trim()

  const comma = opening.lastIndexOf(',', LONGEST_PART)
  const end = comma > 0 ? comma : opening.lastIndexOf(' ', LONGEST_PART)
  return opening.slice(0, end).trim()
}

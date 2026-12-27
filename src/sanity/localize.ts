import { type Locale, otherLocale } from '../config/locales.ts'

type Field<T> = { de?: T | null; en?: T | null } | null | undefined

export interface LocalizedValue<T> {
  value: T
  /** Set only if the text is in the other language, for the lang attribute */
  lang?: Locale
}

/** Picks the language of the page and falls back to the other one. */
export function localize<T>(
  field: Field<T>,
  locale: Locale
): LocalizedValue<T> | undefined {
  if (field?.[locale]) return { value: field[locale] }

  const other = otherLocale(locale)
  if (field?.[other]) return { value: field[other], lang: other }
}

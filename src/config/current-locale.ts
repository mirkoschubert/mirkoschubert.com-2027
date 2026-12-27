import { locale } from 'next/root-params'
import type { Locale } from './locales'

/** Language of the page being rendered. Server Components only. */
export async function currentLocale(): Promise<Locale> {
  return (await locale()) as Locale
}

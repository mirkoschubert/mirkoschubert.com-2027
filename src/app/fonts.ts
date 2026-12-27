import { Literata, Roboto_Flex, Roboto_Mono } from 'next/font/google'

// "subsets" only decides what is preloaded. All other subsets of the font,
// Latin Extended included, are self-hosted too and load when a page needs them.

export const robotoFlex = Roboto_Flex({
  subsets: ['latin'],
  axes: ['wdth', 'opsz'],
  variable: '--font-roboto-flex',
  fallback: ['Roboto', 'Helvetica Neue', 'Arial', 'sans-serif']
})

// Not needed on every page, so the browser fetches these on first use
export const literata = Literata({
  subsets: ['latin'],
  axes: ['opsz'],
  preload: false,
  variable: '--font-literata',
  fallback: ['Georgia', 'serif']
})

export const robotoMono = Roboto_Mono({
  subsets: ['latin'],
  preload: false,
  variable: '--font-roboto-mono',
  fallback: ['ui-monospace', 'monospace']
})

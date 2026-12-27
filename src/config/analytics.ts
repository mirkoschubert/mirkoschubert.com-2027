import { origins } from './locales.ts'

/** Self-hosted Umami, described in the privacy policy. Without both values no script is loaded. */
const src = process.env.NEXT_PUBLIC_UMAMI_SRC
const websiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID

/** Neither previews nor local builds are counted */
const domains = Object.values(origins)
  .map((origin) => new URL(origin).hostname)
  .join()

export const analytics =
  src && websiteId ? { src, websiteId, domains } : undefined

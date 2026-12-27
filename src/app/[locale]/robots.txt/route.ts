import { type Locale, locales, origins } from '@/config/locales'

export const dynamic = 'force-static'
export const generateStaticParams = () => locales.map((locale) => ({ locale }))

/**
 * Collect content to train AI models. Search engines and the search bots of AI
 * assistants are welcome, they send people here.
 */
const trainingBots = [
  // Shared signal of several providers, draft-kelley-aipref-training-preference-signal
  '__usage_ai-training',
  'GPTBot',
  'ClaudeBot',
  'Google-Extended',
  'Applebot-Extended',
  'meta-externalagent',
  'Amazonbot',
  'CCBot'
]

export async function GET(
  _request: Request,
  { params }: RouteContext<'/[locale]/robots.txt'>
) {
  const locale = (await params).locale as Locale
  return new Response(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      '',
      ...trainingBots.map((name) => `User-agent: ${name}`),
      'Disallow: /',
      '',
      `Sitemap: ${origins[locale]}/sitemap.xml`,
      ''
    ].join('\n')
  )
}

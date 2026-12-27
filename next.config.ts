import type { NextConfig } from 'next'
import { analytics } from './src/config/analytics'
import { dataset, projectId } from './src/sanity/project'

const statistics = analytics ? ` ${new URL(analytics.src).origin}` : ''
const isDev = process.env.NODE_ENV === 'development'

/**
 * The browser of a visitor talks to nobody but us and our own statistics. The pages
 * are static, so there is no nonce for the inline scripts of Next.js.
 */
const contentSecurityPolicy = (toolbar?: 'toolbar') => {
  const live = toolbar ? ' https://vercel.live' : ''
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${statistics}${live}`,
    `style-src 'self' 'unsafe-inline'${live}`,
    `img-src 'self' data: blob:${live}${live && ' https://vercel.com'}`,
    "media-src 'self' blob:",
    `font-src 'self'${live}${live && ' https://assets.vercel.com'}`,
    `connect-src 'self'${statistics}${live}${live && ' wss://ws-us3.pusher.com'}`,
    `frame-src 'self'${live}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'"
  ].join('; ')
}

/** The toolbar of Vercel loads only in browsers that have this cookie */
const toolbarCookie = {
  type: 'cookie',
  key: '__vercel_toolbar',
  value: '1'
} as const

const website = '/((?!studio(?:/|$)).*)'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The Studio runs in the browser and has to know its project
  env: { PUBLIC_SANITY_PROJECT_ID: projectId },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        {
          key: 'Permissions-Policy',
          value: 'camera=(), microphone=(), geolocation=()'
        }
      ]
    },
    {
      source: website,
      headers: [{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin' }]
    },
    {
      source: website,
      missing: [toolbarCookie],
      headers: [
        { key: 'Content-Security-Policy', value: contentSecurityPolicy() }
      ]
    },
    {
      source: website,
      has: [toolbarCookie],
      headers: [
        {
          key: 'Content-Security-Policy',
          value: contentSecurityPolicy('toolbar')
        }
      ]
    },
    {
      // The Studio loads from Sanity, and the Sanity dashboard shows it in a frame
      source: '/studio/:path*',
      headers: [
        {
          key: 'Content-Security-Policy',
          value: "frame-ancestors 'self' https://*.sanity.io"
        }
      ]
    }
  ],
  images: {
    // Loaded and resized by our own server, never by the browser of a visitor
    remotePatterns: [
      {
        // Not a URL object, that would rule out parameters like ?w=
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        pathname: `/images/${projectId}/${dataset}/**`
      }
    ],
    formats: ['image/avif', 'image/webp'],
    // The address of a Sanity image changes with its content
    minimumCacheTTL: 60 * 60 * 24 * 31
  },
  experimental: {
    // The root layout sits below [locale], so there is no other place for a 404 page
    globalNotFound: true
  }
}

export default nextConfig

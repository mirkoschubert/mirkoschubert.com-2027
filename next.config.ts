import type { NextConfig } from 'next'
import { dataset, projectId } from './src/sanity/project'

const nextConfig: NextConfig = {
  poweredByHeader: false,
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

import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // The root layout sits below [locale], so there is no other place for a 404 page
    globalNotFound: true
  }
}

export default nextConfig

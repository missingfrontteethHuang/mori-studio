import type { NextConfig } from 'next'
const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'microphone=(), camera=(), geolocation=()' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ]
  },
}
const staticConfig: NextConfig = {
  output: 'export',
  basePath: process.env.NEXT_PUBLIC_MORI_BASE_PATH || '',
}
export default process.env.MORI_STATIC_EXPORT === '1' ? staticConfig : nextConfig

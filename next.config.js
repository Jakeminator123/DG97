/** @type {import('next').NextConfig} */
const { securityHeaders } = require('./lib/security-headers');

const isDev = process.env.NODE_ENV === 'development';

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  generateEtags: false,
  // Disable production browser source maps to prevent webpack:// errors
  productionBrowserSourceMaps: false,
  // Fix for hot reload flickering
  experimental: {
    optimizePackageImports: ['framer-motion'],
  },
  // Better dev experience
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 5,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'dg97.se',
      },
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
  },
  // Äldre prisguiden är ersatt av 2026-versionen. 301 så att länkkraft och bokmärken följer med.
  async redirects() {
    return [
      {
        source: '/blogg/vad-kostar-ett-kontorshotell-i-stockholm',
        destination: '/blogg/vad-kostar-ett-kontorshotell-i-stockholm-2026',
        statusCode: 301,
      },
    ];
  },
  // Enable compression (gzip/brotli)
  compress: true,
  // Security headers (disabled in dev to prevent white screen)
  async headers() {
    if (isDev) {
      return [];
    }
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/videos/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
  // Production optimizations
  // experimental: {
  //   optimizeCss: true, // Requires critters package
  // },
}

module.exports = nextConfig

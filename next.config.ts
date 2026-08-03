import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: true,
  images: { unoptimized: true },
  // REMOVED trailingSlash: true. This was the source of the RSC payload routing bugs.
}

export default nextConfig

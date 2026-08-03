import type { MetadataRoute } from 'next'
import { HAS_URL, SITE_URL, url } from '@/lib/site'

export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  const base = {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/_next/', '/404', '/*.txt$'],
      },
    ],
  } as MetadataRoute.Robots

  if (HAS_URL) {
    base.sitemap = `${SITE_URL}/sitemap.xml`
    base.host = url().replace(/\/$/, '')
  }

  return base
}

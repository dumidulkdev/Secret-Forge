import type { MetadataRoute } from 'next'
import { GENERATORS } from '@/lib/generators'
import { url, PRIORITY_SLUGS, HAS_URL } from '@/lib/site'

export const dynamic = 'force-static'

/**
 * When NEXT_PUBLIC_SITE_URL is unset, absolute URLs in the sitemap would be
 * garbage. Return an empty array — the sitemap route still responds (200 with
 * an empty XML document), which is valid and causes no crawl error.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!HAS_URL) return []

  const lastModified = new Date(process.env.BUILD_DATE ?? Date.now())

  const core: MetadataRoute.Sitemap = [
    { url: url('/'), lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: url('bundle'), lastModified, changeFrequency: 'monthly', priority: 0.9 },
    { url: url('security'), lastModified, changeFrequency: 'monthly', priority: 0.6 },
  ]

  const generators: MetadataRoute.Sitemap = GENERATORS.map((g) => ({
    url: url(g.slug),
    lastModified,
    changeFrequency: 'monthly' as const,
    // Priority is relative within the site — it ranks our own URLs against
    // each other for crawl budget, it is not a ranking signal.
    priority: PRIORITY_SLUGS.has(g.slug) ? 0.9 : 0.7,
  }))

  return [...core, ...generators]
}

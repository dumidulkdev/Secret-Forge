import type { Metadata } from 'next'
import { JsonLd, breadcrumbLd } from '@/lib/seo'
import { SITE, url, ogUrl, HAS_URL } from '@/lib/site'

const title = '.env File Generator — Bundle Multiple Secrets'
const description =
  'Generate every secret your project needs at once and copy a ready-made .env file. Presets for Next.js, Django, Rails, Laravel, and Express. Runs entirely in your browser.'

export const metadata: Metadata = {
  title,
  description,
  keywords: ['env file generator', 'dotenv generator', 'environment variables', 'secrets bundle', 'env secrets'],
  alternates: { canonical: '/bundle/' },
  ...(HAS_URL
    ? {
        openGraph: {
          type: 'website' as const,
          siteName: SITE.name,
          title: `${title} — ${SITE.name}`,
          description,
          locale: SITE.locale,
          url: url('bundle'),
        },
        twitter: {
          card: 'summary_large_image' as const,
          title,
          description,
        },
      }
    : {}),
}

export default function BundleLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: 'All generators', path: '/' },
          { name: '.env bundle', path: 'bundle' },
        ])}
      />
      {children}
    </>
  )
}

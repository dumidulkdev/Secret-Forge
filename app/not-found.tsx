import type { Metadata } from 'next'
import Link from 'next/link'
import { CornerTicks } from '@/components/panel/Panel'

// A soft-404 that indexes is a real SEO liability on a site with 34 near-
// sibling routes — keep it out of the index explicitly.
export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
}

export default function NotFound() {
  return (
    <div className="relative border border-line bg-panel p-8">
      <CornerTicks />
      <div className="num text-2xs text-faint">404</div>
      <h1 className="mt-3 text-base font-semibold text-text">No generator at this address</h1>
      <p className="mt-2 max-w-md text-xs text-dim">
        The URL doesn&rsquo;t match any generator in the registry. Try the index, or press{' '}
        <span className="num border border-line px-1 text-[10px] text-faint">⌘K</span> to search.
      </p>
      <Link href="/" className="mt-5 inline-block border border-accent bg-accent/10 px-4 py-2 transition-colors hover:bg-accent/20">
        <span className="lbl" style={{ color: 'var(--color-accent)' }}>
          All generators
        </span>
      </Link>
    </div>
  )
}

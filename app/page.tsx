import Link from 'next/link'
import { CATEGORIES, byCategory, GENERATOR_COUNT, GENERATORS } from '@/lib/generators'
import { Panel, CornerTicks } from '@/components/panel/Panel'
import { JsonLd, itemListLd, seoTitle } from '@/lib/seo'

export default function Home() {
  return (
    <div className="space-y-8">
      <JsonLd data={itemListLd(GENERATORS)} />
      {/* Masthead — spec sheet, not a marketing hero. */}
      <div className="relative border border-line bg-panel p-6 sm:p-8">
        <CornerTicks />
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-lg font-semibold tracking-tight text-text">Secret Forge</h1>
          <span className="lbl-faint">v1.0</span>
        </div>
        <p className="mt-3 max-w-xl text-xs leading-relaxed text-dim">
          {GENERATOR_COUNT} generators for passwords, JWT secrets, framework keys, identifiers, and
          cryptographic keypairs. Everything is produced by your browser&rsquo;s CSPRNG and stays in this
          tab — no request is ever made.
        </p>

        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-line pt-5">
          <Stat label="Generators" value={String(GENERATOR_COUNT)} />
          <Stat label="Network calls" value="0" accent />
          <Stat label="Source" value="crypto.getRandomValues" />
        </dl>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/password/"
            className="border border-accent bg-accent/10 px-4 py-2 transition-colors hover:bg-accent/20"
          >
            <span className="lbl" style={{ color: 'var(--color-accent)' }}>
              Generate a password
            </span>
          </Link>
          <Link href="/bundle/" className="border border-line px-4 py-2 transition-colors hover:border-line-hot hover:bg-raised">
            <span className="lbl">Build a .env bundle</span>
          </Link>
        </div>
      </div>

      {/* Catalogue */}
      {CATEGORIES.map((cat, ci) => {
        const items = byCategory(cat.key)
        return (
          <section key={cat.key}>
            <div className="mb-3 flex items-baseline gap-3">
              <span className="num text-2xs text-faint">{String(ci + 1).padStart(2, '0')}</span>
              <h2 className="lbl text-text">{cat.label}</h2>
              <span className="h-px flex-1 self-center bg-line" />
              <span className="text-2xs text-faint">{cat.blurb}</span>
            </div>

            <ul className="grid gap-px border border-line bg-line sm:grid-cols-2">
              {items.map((g) => (
                <li key={g.slug} className="bg-panel">
                  <Link href={`/${g.slug}/`} className="group block h-full p-4 transition-colors hover:bg-raised">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-text">{g.name}</span>
                      <span className="text-2xs text-faint transition-colors group-hover:text-accent">→</span>
                    </div>
                    <p className="mt-1.5 text-2xs leading-relaxed text-dim">{g.blurb}</p>
                    {/* Anchor text visible to crawlers uses the query form. */}
                    <span className="sr-only-live">{seoTitle(g)}</span>
                    {g.envKey && (
                      <span className="num mt-2.5 inline-block border border-line px-1.5 py-0.5 text-[10px] text-faint">
                        {g.envKey}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
              {items.length % 2 === 1 && <li className="hidden bg-panel sm:block" aria-hidden />}
            </ul>
          </section>
        )
      })}

      <Panel title="How this works">
        <div className="grid gap-5 p-5 sm:grid-cols-3">
          <Point n="01" title="Nothing is sent">
            The site is a static export with a CSP of <span className="num text-faint">connect-src &apos;none&apos;</span>. Any
            accidental network call would fail rather than leak.
          </Point>
          <Point n="02" title="Unbiased randomness">
            Bytes come from <span className="num text-faint">crypto.getRandomValues</span>, mapped to characters with
            rejection sampling so no character is over-represented.
          </Point>
          <Point n="03" title="Nothing is kept">
            Secrets live in memory only. Options persist locally; generated values never do, and never touch the URL.
          </Point>
        </div>
      </Panel>
    </div>
  )
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <dt className="lbl-faint mb-1">{label}</dt>
      <dd className="num text-xs" style={{ color: accent ? 'var(--color-accent)' : 'var(--color-text)' }}>
        {value}
      </dd>
    </div>
  )
}

function Point({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline gap-2">
        <span className="num text-2xs text-accent">{n}</span>
        <span className="lbl text-text">{title}</span>
      </div>
      <p className="text-2xs leading-relaxed text-dim">{children}</p>
    </div>
  )
}

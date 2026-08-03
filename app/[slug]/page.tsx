import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { GENERATORS, getGenerator, byCategory, CATEGORIES } from '@/lib/generators'
import { GeneratorPanel } from '@/components/GeneratorPanel'
import { JsonLd, generatorMetadata, appLd, breadcrumbLd, faqLd, seoTitle } from '@/lib/seo'

export function generateStaticParams() {
  return GENERATORS.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const g = getGenerator(slug)
  if (!g) return {}
  return generatorMetadata(g)
}

export default async function GeneratorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const generator = getGenerator(slug)
  if (!generator) notFound()

  const cat = CATEGORIES.find((c) => c.key === generator.category)
  const siblings = byCategory(generator.category).filter((g) => g.slug !== generator.slug)

  return (
    <div className="space-y-5">
      <JsonLd
        data={[
          appLd(generator),
          breadcrumbLd([
            { name: 'All generators', path: '/' },
            { name: seoTitle(generator), path: generator.slug },
          ]),
          faqLd(generator),
        ]}
      />

      <div>
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2">
          <Link href="/" className="lbl-faint transition-colors hover:text-accent">
            All
          </Link>
          <span className="text-faint">/</span>
          <span className="lbl-faint">{cat?.label}</span>
        </nav>
        {/* H1 carries the query form; the panel header shows the precise name. */}
        <h1 className="text-lg font-semibold tracking-tight text-text">{seoTitle(generator)}</h1>
        <p className="mt-1.5 text-xs text-dim">{generator.blurb}</p>
      </div>

      <GeneratorPanel slug={generator.slug} />

      {siblings.length > 0 && (
        <div className="pt-2">
          <div className="mb-3 flex items-center gap-3">
            <span className="lbl-faint">More in {cat?.label}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <ul className="flex flex-wrap gap-2">
            {siblings.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/${s.slug}`}
                  className="block border border-line px-3 py-1.5 text-2xs text-dim transition-colors hover:border-line-hot hover:bg-raised hover:text-text"
                >
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

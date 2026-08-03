import type { Metadata } from 'next'
import type { Generator } from '@/lib/generators/types'
import { SITE, url, canonical, ogUrl, HAS_URL } from './site'

/**
 * Search-intent title. People type "jwt secret generator", not "JWT Secret
 * (HMAC)", so the title targets the query while the H1 keeps the precise name.
 */
export function seoTitle(g: Generator): string {
  return g.seoName ?? `${g.name} Generator`
}

/**
 * Meta description, ~150-160 chars. Built from the blurb plus the standing
 * privacy claim, which is the actual differentiator in SERPs for this category.
 */
export function seoDescription(g: Generator): string {
  const base = `Free ${seoTitle(g).toLowerCase()}. ${g.blurb} Runs entirely in your browser — never transmitted, never stored.`
  return base.length <= 158 ? base : base.slice(0, 155).replace(/\s+\S*$/, '') + '…'
}

export function generatorMetadata(g: Generator): Metadata {
  const title = seoTitle(g)
  const description = seoDescription(g)
  const path = canonical(g.slug)

  return {
    title,
    description,
    keywords: [...(g.keywords ?? []), 'generator', 'secure', 'random', 'client-side'],
    alternates: { canonical: path },
    openGraph: HAS_URL
      ? {
          type: 'website',
          siteName: SITE.name,
          title: `${title} — ${SITE.name}`,
          description,
          locale: SITE.locale,
          url: ogUrl(g.slug),
        }
      : undefined,
    twitter: HAS_URL
      ? {
          card: 'summary_large_image',
          title: `${title} — ${SITE.name}`,
          description,
        }
      : undefined,
  }
}

/* ── JSON-LD ───────────────────────────────────────────────────────────
   Omits @id and url when no domain is set. Structured Data Testing Tool
   still validates these as correct — just without absolute URLs. */

type Json = Record<string, unknown>

/** Site-level entity, emitted once in the root layout. */
export function websiteLd(): Json {
  const base: Json = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    description: SITE.description,
    inLanguage: SITE.lang,
  }
  if (HAS_URL) {
    base['@id'] = `${url()}#website`
    base.url = url()
  }
  return base
}

export function appLd(g?: Generator): Json {
  const name = g ? `${seoTitle(g)} — ${SITE.name}` : SITE.name
  const base: Json = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description: g ? seoDescription(g) : SITE.description,
    applicationCategory: 'SecurityApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires a browser with the Web Crypto API',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    featureList: g
      ? [g.blurb, 'Client-side generation', 'No data transmitted']
      : ['34 secret generators', 'Client-side generation', 'No data transmitted', '.env bundle export'],
    inLanguage: SITE.lang,
  }
  if (HAS_URL) {
    base['@id'] = `${g ? url(g.slug) : url()}#app`
    base.url = g ? url(g.slug) : url()
  }
  return base
}

export function breadcrumbLd(trail: { name: string; path: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => {
      const entry: Record<string, unknown> = {
        '@type': 'ListItem',
        position: i + 1,
        name: t.name,
      }
      if (HAS_URL) entry.item = url(t.path)
      return entry
    }),
  }
}

/**
 * FAQ built from the explainer prose already written for each generator.
 * Only emitted when both answers are substantial — thin FAQ markup is a
 * manual-action risk, not a ranking win.
 */
export function faqLd(g: Generator): Json | null {
  const { what, why } = g.explainer
  if (what.length < 80 || why.length < 80) return null

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `How does the ${g.name.toLowerCase()} generator work?`,
        acceptedAnswer: { '@type': 'Answer', text: what },
      },
      {
        '@type': 'Question',
        name: `What should I watch out for when using a ${g.name.toLowerCase()}?`,
        acceptedAnswer: { '@type': 'Answer', text: why },
      },
      {
        '@type': 'Question',
        name: 'Is anything sent to a server?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: "No. Every value is generated in your browser with the Web Crypto API. The site is a static export with a Content-Security-Policy of connect-src 'none', so no network request can be made at all.",
        },
      },
    ],
  }
}

/** ItemList for the index — helps Google understand the catalogue shape. */
export function itemListLd(items: Generator[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${SITE.name} generators`,
    numberOfItems: items.length,
    itemListElement: items.map((g, i) => {
      const entry: Record<string, unknown> = {
        '@type': 'ListItem',
        position: i + 1,
        name: seoTitle(g),
      }
      if (HAS_URL) entry.url = url(g.slug)
      return entry
    }),
  }
}

/** Renders one or more JSON-LD blocks. */
export function JsonLd({ data }: { data: Json | (Json | null)[] }) {
  const blocks = (Array.isArray(data) ? data : [data]).filter(Boolean) as Json[]
  return (
    <>
      {blocks.map((d, i) => (
        <script
          key={i}
          type="application/ld+json"
          // Content is built from our own module constants, never user input.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, '\\u003c') }}
        />
      ))}
    </>
  )
}

/**
 * Canonical site configuration. Every absolute URL — canonicals, sitemap,
 * OG tags, JSON-LD — derives from here so they can never disagree.
 *
 * Set NEXT_PUBLIC_SITE_URL at build time. If unset, absolute URLs are
 * omitted (the site works fine without a domain — just no sitemap/JSON-LD
 * absolute references until you set one).
 */
const RAW = process.env.NEXT_PUBLIC_SITE_URL ?? ''

export const SITE_URL = RAW ? RAW.replace(/\/+$/, '') : ''

/** True when a real origin has been configured (not an IP placeholder). */
export const HAS_URL = SITE_URL.length > 0

export const SITE = {
  name: 'Secret Forge',
  shortName: 'SecretForge',
  tagline: 'Generate secrets locally. Nothing is ever transmitted.',
  description:
    '34 cryptographic secret generators that run entirely in your browser. Passwords, JWT secrets, framework keys, UUIDs, and keypairs — generated with the Web Crypto API, never transmitted, never stored.',
  locale: 'en_US',
  lang: 'en',
  themeColor: '#0a0b0d',
} as const

/**
 * Absolute URL for a route. Returns empty string when NEXT_PUBLIC_SITE_URL
 * is unset — callers should omit the field rather than emit garbage.
 */
export function url(path = '/'): string {
  if (!HAS_URL) return ''
  const clean = path.replace(/^\/+/, '').replace(/\/+$/, '')
  return clean ? `${SITE_URL}/${clean}/` : `${SITE_URL}/`
}

/** Relative canonical path. Always safe — never depends on a domain. */
export function canonical(path = '/'): string {
  const clean = path.replace(/^\/+/, '').replace(/\/+$/, '')
  return clean ? `/${clean}/` : '/'
}

/** OG URL, or undefined when no domain is set (OpenGraph rejects relative URLs). */
export function ogUrl(path = '/'): string | undefined {
  return HAS_URL ? url(path) : undefined
}

/** Highest-intent routes — these carry the search traffic for this category. */
export const PRIORITY_SLUGS = new Set([
  'password',
  'passphrase',
  'jwt-secret',
  'api-key',
  'uuid-v4',
  'random-bytes',
  'django-secret-key',
  'auth-secret',
])

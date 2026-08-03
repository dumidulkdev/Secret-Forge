import type { Generator, Category } from './types'
import { passwordGenerators } from './passwords'
import { jwtGenerators } from './jwt'
import { jwtKeypairGenerators } from './jwt-keypairs'
import { frameworkGenerators } from './frameworks'
import { identifierGenerators } from './identifiers'
import { cryptoGenerators } from './crypto-material'
import { authGenerators } from './auth'

export const GENERATORS: Generator[] = [
  ...passwordGenerators,
  ...jwtGenerators,
  ...jwtKeypairGenerators,
  ...frameworkGenerators,
  ...identifierGenerators,
  ...cryptoGenerators,
  ...authGenerators,
]

// Duplicate slugs would silently shadow a route at build time.
const seen = new Set<string>()
for (const g of GENERATORS) {
  if (seen.has(g.slug)) throw new Error(`Duplicate generator slug: ${g.slug}`)
  seen.add(g.slug)
}

export const BY_SLUG = new Map(GENERATORS.map((g) => [g.slug, g]))

export function getGenerator(slug: string): Generator | undefined {
  return BY_SLUG.get(slug)
}

export function byCategory(cat: Category): Generator[] {
  return GENERATORS.filter((g) => g.category === cat)
}

/** Generators eligible for .env bundle mode. */
export const ENV_GENERATORS = GENERATORS.filter((g) => g.envKey)

export const GENERATOR_COUNT = GENERATORS.length

/** Substring match over name, blurb, slug, and keywords. */
export function search(q: string): Generator[] {
  const needle = q.trim().toLowerCase()
  if (!needle) return GENERATORS
  return GENERATORS.filter((g) =>
    [g.name, g.blurb, g.slug, ...(g.keywords ?? [])].some((s) => s.toLowerCase().includes(needle)),
  )
}

export * from './types'

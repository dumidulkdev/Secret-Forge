/**
 * Generator descriptors. One page (app/[slug]/page.tsx) renders any of these,
 * so adding a generator means adding one entry — never a new page.
 */

export type Category =
  | 'passwords'
  | 'jwt'
  | 'frameworks'
  | 'identifiers'
  | 'crypto'
  | 'auth'

export const CATEGORIES: { key: Category; label: string; blurb: string }[] = [
  { key: 'passwords', label: 'Passwords', blurb: 'Human-facing secrets' },
  { key: 'jwt', label: 'JWT & API', blurb: 'Tokens, signing keys, API credentials' },
  { key: 'frameworks', label: 'Framework Secrets', blurb: 'Exact formats each framework expects' },
  { key: 'identifiers', label: 'Identifiers', blurb: 'Non-secret unique IDs' },
  { key: 'crypto', label: 'Cryptographic Material', blurb: 'Raw keys, keypairs, salts' },
  { key: 'auth', label: 'Auth & Access', blurb: 'MFA, recovery, network credentials' },
]

export type Field =
  | { kind: 'slider'; key: string; label: string; min: number; max: number; step?: number; default: number; ticks?: number[]; unit?: string }
  | { kind: 'toggle'; key: string; label: string; default: boolean; hint?: string }
  | { kind: 'select'; key: string; label: string; options: { value: string; label: string }[]; default: string }
  | { kind: 'text'; key: string; label: string; default: string; placeholder?: string; maxLength?: number }
  | { kind: 'stepper'; key: string; label: string; min: number; max: number; default: number; unit?: string }

export type Opts = Record<string, string | number | boolean>

export type Output = {
  value: string
  label?: string
  wrap?: boolean
  /** Alternate representations of the same bytes; renders a tab switcher. */
  encodings?: Record<string, string>
  /** Renders a QR code beneath the value (TOTP otpauth:// URIs). */
  qr?: string
}

export type Result = {
  outputs: Output[]
  /** Omitted where entropy is meaningless (e.g. identifiers, derived values). */
  entropyBits?: number
  /** True when entropyBits is an upper bound rather than exact (see randomStringRequiring). */
  entropyApprox?: boolean
  meta?: { label: string; value: string }[]
  warning?: string
  /** Shown instead of the entropy meter where bits don't apply. */
  entropyNote?: string
}

export type Generator = {
  slug: string
  name: string
  /**
   * Title-tag form when it differs from the display name — people search
   * "jwt secret generator", not "JWT Secret (HMAC)". Defaults to
   * `${name} Generator`.
   */
  seoName?: string
  category: Category
  blurb: string
  keywords?: string[]
  fields: Field[]
  generate: (o: Opts) => Result | Promise<Result>
  explainer: { what: string; why: string; docsUrl?: string }
  /** Presence enables inclusion in .env bundle mode. */
  envKey?: string
  /** Generation is slow (asymmetric keygen) — UI shows a pending state. */
  slow?: boolean
}

/** Read a field's value from opts, falling back to the declared default. */
export function defaults(fields: Field[]): Opts {
  const o: Opts = {}
  for (const f of fields) o[f.key] = f.default
  return o
}

export const num = (o: Opts, k: string, d = 0): number => (typeof o[k] === 'number' ? (o[k] as number) : d)
export const bool = (o: Opts, k: string, d = false): boolean => (typeof o[k] === 'boolean' ? (o[k] as boolean) : d)
export const str = (o: Opts, k: string, d = ''): string => (typeof o[k] === 'string' ? (o[k] as string) : d)

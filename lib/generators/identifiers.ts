import { randomBytes, randomInt, randomString } from '@/lib/random'
import { bits } from '@/lib/entropy'
import { toHex } from '@/lib/encoding'
import { CROCKFORD32 } from '@/lib/charsets'
import { customAlphabet } from 'nanoid'
import { init as cuid2Init } from '@paralleldrive/cuid2'
import type { Generator, Result } from './types'
import { num, str } from './types'

/** RFC 9562 §5.4 — 122 random bits, version 4, variant 10xx. */
function uuidV4(): string {
  const b = randomBytes(16)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = toHex(b)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** RFC 9562 §5.7 — 48-bit ms timestamp, then 74 random bits. */
function uuidV7(nowMs: number): string {
  const b = randomBytes(16)
  const ts = BigInt(nowMs)
  b[0] = Number((ts >> 40n) & 0xffn)
  b[1] = Number((ts >> 32n) & 0xffn)
  b[2] = Number((ts >> 24n) & 0xffn)
  b[3] = Number((ts >> 16n) & 0xffn)
  b[4] = Number((ts >> 8n) & 0xffn)
  b[5] = Number(ts & 0xffn)
  b[6] = (b[6] & 0x0f) | 0x70
  b[8] = (b[8] & 0x3f) | 0x80
  const h = toHex(b)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Crockford base32: 48-bit time + 80 random bits. */
function ulid(nowMs: number): string {
  let ts = ''
  let t = nowMs
  for (let i = 9; i >= 0; i--) {
    ts = CROCKFORD32[t % 32] + ts
    t = Math.floor(t / 32)
  }
  let rand = ''
  for (let i = 0; i < 16; i++) rand += CROCKFORD32[randomInt(32)]
  return ts + rand
}

function batched(fn: () => string, count: number): Result['outputs'] {
  if (count === 1) return [{ value: fn() }]
  const lines: string[] = []
  for (let i = 0; i < count; i++) lines.push(fn())
  return [{ value: lines.join('\n'), wrap: true }]
}

const BATCH = { kind: 'stepper', key: 'count', label: 'Count', min: 1, max: 100, default: 1 } as const

export const uuid4: Generator = {
  slug: 'uuid-v4',
  name: 'UUID v4',
  seoName: 'UUID v4 Generator',
  category: 'identifiers',
  blurb: '122 random bits in the standard 8-4-4-4-12 form.',
  keywords: ['uuid', 'guid', 'v4', 'random', 'identifier'],
  fields: [BATCH],
  generate: (o) => ({
    outputs: batched(uuidV4, num(o, 'count', 1)),
    entropyBits: 122,
    meta: [
      { label: 'Version', value: '4 (random)' },
      { label: 'Random bits', value: '122 of 128' },
    ],
  }),
  explainer: {
    what: '16 CSPRNG bytes with 6 bits overwritten to encode version 4 and the RFC 9562 variant.',
    why: '122 bits means collisions are not a practical concern. UUIDv4 is unpredictable, which makes it safe as a public identifier — but it is random, so it fragments B-tree indexes when used as a primary key. Prefer v7 there.',
    docsUrl: 'https://datatracker.ietf.org/doc/html/rfc9562#section-5.4',
  },
}

export const uuid7: Generator = {
  slug: 'uuid-v7',
  name: 'UUID v7',
  seoName: 'UUID v7 Generator',
  category: 'identifiers',
  blurb: 'Time-ordered UUID — sorts by creation, indexes well.',
  keywords: ['uuid', 'v7', 'sortable', 'time-ordered', 'database', 'primary key'],
  fields: [BATCH],
  generate: (o) => {
    const now = Date.now()
    let i = 0
    // Monotonic within a batch: same millisecond would otherwise sort arbitrarily.
    return {
      outputs: batched(() => uuidV7(now + i++), num(o, 'count', 1)),
      entropyBits: 74,
      meta: [
        { label: 'Version', value: '7 (time-ordered)' },
        { label: 'Random bits', value: '74 of 128' },
      ],
      warning: 'Embeds a millisecond timestamp — reveals creation time. Do not use where that is sensitive.',
    }
  },
  explainer: {
    what: 'A 48-bit Unix millisecond timestamp followed by 74 random bits, in standard UUID form.',
    why: 'Because the high bits increase over time, inserts land at the right edge of a B-tree instead of scattering. This is the main reason to prefer v7 over v4 for database primary keys.',
    docsUrl: 'https://datatracker.ietf.org/doc/html/rfc9562#section-5.7',
  },
}

export const nanoId: Generator = {
  slug: 'nanoid',
  name: 'NanoID',
  seoName: 'NanoID Generator',
  category: 'identifiers',
  blurb: 'Compact URL-safe ID with a live collision estimate.',
  keywords: ['nanoid', 'short', 'url-safe', 'identifier'],
  fields: [
    { kind: 'slider', key: 'size', label: 'Size', min: 8, max: 36, default: 21, ticks: [8, 12, 21, 36] },
    {
      kind: 'select',
      key: 'alphabet',
      label: 'Alphabet',
      default: 'default',
      options: [
        { value: 'default', label: 'A-Za-z0-9_-  (64)' },
        { value: 'alnum', label: 'A-Za-z0-9  (62)' },
        { value: 'lower', label: 'a-z0-9  (36)' },
        { value: 'hex', label: '0-9a-f  (16)' },
        { value: 'numbers', label: '0-9  (10)' },
      ],
    },
    BATCH,
  ],
  generate: (o) => {
    const size = num(o, 'size', 21)
    const alphabets: Record<string, string> = {
      default: 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict',
      alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
      lower: 'abcdefghijklmnopqrstuvwxyz0123456789',
      hex: '0123456789abcdef',
      numbers: '0123456789',
    }
    const alphabet = alphabets[str(o, 'alphabet', 'default')] ?? alphabets.default
    const gen = customAlphabet(alphabet, size)
    const entropy = bits(size, alphabet.length)

    // Birthday bound: ~50% collision chance at sqrt(2 * 2^H * ln2) draws.
    const halfLife = Math.sqrt(2 * 2 ** entropy * Math.LN2)
    const exp = Math.floor(Math.log10(halfLife))

    return {
      outputs: batched(() => gen(), num(o, 'count', 1)),
      entropyBits: entropy,
      meta: [
        { label: 'Alphabet', value: `${alphabet.length} chars` },
        { label: '50% collision at', value: `~10^${exp} IDs` },
      ],
    }
  },
  explainer: {
    what: 'A fixed-length ID drawn uniformly from your chosen alphabet, using the same construction as the nanoid library.',
    why: 'The collision estimate is the birthday bound — roughly √(2·2^H·ln2) IDs for a 50% chance of any pair colliding. Shrinking the alphabet or size lowers it fast, so check the number before going below the 21-character default.',
  },
}

export const ulidGen: Generator = {
  slug: 'ulid',
  name: 'ULID',
  seoName: 'ULID Generator',
  category: 'identifiers',
  blurb: 'Sortable 26-character ID in Crockford base32.',
  keywords: ['ulid', 'sortable', 'lexicographic', 'crockford'],
  fields: [BATCH],
  generate: (o) => {
    const now = Date.now()
    let i = 0
    return {
      outputs: batched(() => ulid(now + i++), num(o, 'count', 1)),
      entropyBits: 80,
      meta: [
        { label: 'Length', value: '26 chars' },
        { label: 'Random bits', value: '80' },
      ],
      warning: 'Embeds a millisecond timestamp — reveals creation time.',
    }
  },
  explainer: {
    what: '48 bits of timestamp plus 80 random bits, encoded in Crockford base32 (no I, L, O, or U).',
    why: 'Lexicographic sort order matches chronological order, and the alphabet avoids characters people misread. UUIDv7 now covers the same use case with a standard format — prefer it for new systems.',
  },
}

export const cuid2Gen: Generator = {
  slug: 'cuid2',
  name: 'CUID2',
  seoName: 'CUID2 Generator',
  category: 'identifiers',
  blurb: 'Collision-resistant ID, hashed rather than sequential.',
  keywords: ['cuid', 'cuid2', 'identifier'],
  fields: [
    { kind: 'slider', key: 'length', label: 'Length', min: 8, max: 32, default: 24, ticks: [8, 16, 24, 32] },
    BATCH,
  ],
  generate: (o) => {
    const length = num(o, 'length', 24)
    const gen = cuid2Init({ length })
    return {
      outputs: batched(() => gen(), num(o, 'count', 1)),
      entropyBits: bits(length, 36),
      meta: [{ label: 'Length', value: `${length} chars` }],
    }
  },
  explainer: {
    what: 'A hashed identifier combining random entropy, a counter, and a fingerprint — always starting with a letter.',
    why: 'Unlike ULID and UUIDv7, CUID2 deliberately leaks no timestamp and is not sortable. Choose it when creation-time disclosure matters more than index locality.',
  },
}

export const identifierGenerators = [uuid4, uuid7, nanoId, ulidGen, cuid2Gen]

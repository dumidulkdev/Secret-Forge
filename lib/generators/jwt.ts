import { randomBytes, randomString } from '@/lib/random'
import { byteBits, bits } from '@/lib/entropy'
import { toHex, toBase64, toBase64Url, allEncodings } from '@/lib/encoding'
import { ALNUM } from '@/lib/charsets'
import type { Generator } from './types'
import { num, str, bool } from './types'

/** RFC 7518 §3.2: the HMAC key must be at least the hash output size. */
const HS_MIN_BYTES = { HS256: 32, HS384: 48, HS512: 64 } as const

export const jwtSecret: Generator = {
  slug: 'jwt-secret',
  name: 'JWT Secret (HMAC)',
  seoName: 'JWT Secret Generator',
  category: 'jwt',
  blurb: 'Symmetric signing key for HS256/384/512, sized to the algorithm.',
  keywords: ['jwt', 'hmac', 'hs256', 'token', 'sign', 'secret'],
  envKey: 'JWT_SECRET',
  fields: [
    {
      kind: 'select',
      key: 'alg',
      label: 'Algorithm',
      default: 'HS256',
      options: [
        { value: 'HS256', label: 'HS256 · min 32 bytes' },
        { value: 'HS384', label: 'HS384 · min 48 bytes' },
        { value: 'HS512', label: 'HS512 · min 64 bytes' },
      ],
    },
    { kind: 'slider', key: 'bytes', label: 'Key size', min: 32, max: 128, default: 32, ticks: [32, 48, 64, 128], unit: 'bytes' },
    {
      kind: 'select',
      key: 'fmt',
      label: 'Format',
      default: 'base64url',
      options: [
        { value: 'base64url', label: 'base64url' },
        { value: 'base64', label: 'base64' },
        { value: 'hex', label: 'hex' },
      ],
    },
  ],
  generate: (o) => {
    const alg = str(o, 'alg', 'HS256') as keyof typeof HS_MIN_BYTES
    const min = HS_MIN_BYTES[alg] ?? 32
    const requested = num(o, 'bytes', 32)
    // Clamp up rather than emit an under-spec key — a short HMAC key is a real
    // vulnerability, not a preference.
    const size = Math.max(requested, min)
    const b = randomBytes(size)
    const fmt = str(o, 'fmt', 'base64url')
    const enc = allEncodings(b)

    return {
      outputs: [{ value: enc[fmt] ?? enc.base64url, encodings: { hex: enc.hex, base64: enc.base64, base64url: enc.base64url } }],
      entropyBits: byteBits(size),
      meta: [
        { label: 'Algorithm', value: alg },
        { label: 'Key size', value: `${size} bytes` },
      ],
      warning: requested < min ? `Raised to ${min} bytes — ${alg} requires at least that per RFC 7518 §3.2.` : undefined,
    }
  },
  explainer: {
    what: 'Raw CSPRNG bytes encoded for pasting into an environment variable. The key size floor is enforced per algorithm.',
    why: 'HMAC security is capped by key length: an HS256 key shorter than 32 bytes weakens the signature regardless of how the token is used. Never reuse this key across environments, and never commit it.',
    docsUrl: 'https://datatracker.ietf.org/doc/html/rfc7518#section-3.2',
  },
}

export const apiKey: Generator = {
  slug: 'api-key',
  name: 'API Key',
  seoName: 'API Key Generator',
  category: 'jwt',
  blurb: 'Prefixed key in the Stripe/GitHub style, for issuing to clients.',
  keywords: ['api', 'key', 'token', 'prefix', 'sk_live'],
  envKey: 'API_KEY',
  fields: [
    { kind: 'text', key: 'prefix', label: 'Prefix', default: 'sk_live_', placeholder: 'sk_live_', maxLength: 16 },
    { kind: 'slider', key: 'length', label: 'Body length', min: 16, max: 64, default: 32, ticks: [16, 24, 32, 48, 64] },
    { kind: 'toggle', key: 'lowercase', label: 'Lowercase + digits only', default: false, hint: 'Case-insensitive systems' },
  ],
  generate: (o) => {
    const prefix = str(o, 'prefix', '')
    const length = num(o, 'length', 32)
    const charset = bool(o, 'lowercase') ? 'abcdefghijklmnopqrstuvwxyz0123456789' : ALNUM
    const body = randomString(length, charset)
    return {
      outputs: [{ value: prefix + body }],
      entropyBits: bits(length, charset.length),
      meta: [
        { label: 'Prefix', value: prefix || '(none)' },
        { label: 'Body', value: `${length} chars` },
      ],
    }
  },
  explainer: {
    what: 'A visible prefix plus a uniformly random body. The prefix carries no entropy — it exists so keys are identifiable.',
    why: 'Prefixes let secret scanners recognise a leaked key in a commit and let you route by environment. Store only a hash of the key server-side, never the key itself.',
  },
}

export const webhookSecret: Generator = {
  slug: 'webhook-secret',
  name: 'Webhook Signing Secret',
  seoName: 'Webhook Secret Generator',
  category: 'jwt',
  blurb: 'Shared secret for HMAC payload signatures.',
  keywords: ['webhook', 'signature', 'hmac', 'stripe', 'github'],
  envKey: 'WEBHOOK_SECRET',
  fields: [
    { kind: 'slider', key: 'bytes', label: 'Size', min: 16, max: 64, default: 32, ticks: [16, 32, 64], unit: 'bytes' },
    {
      kind: 'select',
      key: 'fmt',
      label: 'Format',
      default: 'hex',
      options: [
        { value: 'hex', label: 'hex' },
        { value: 'base64', label: 'base64' },
        { value: 'prefixed', label: 'whsec_ prefixed' },
      ],
    },
  ],
  generate: (o) => {
    const size = num(o, 'bytes', 32)
    const b = randomBytes(size)
    const fmt = str(o, 'fmt', 'hex')
    const value = fmt === 'prefixed' ? `whsec_${toBase64(b)}` : fmt === 'base64' ? toBase64(b) : toHex(b)
    return {
      outputs: [{ value }],
      entropyBits: byteBits(size),
      meta: [{ label: 'Size', value: `${size} bytes` }],
    }
  },
  explainer: {
    what: 'A shared secret both sides use to HMAC the request body, so the receiver can verify the sender.',
    why: 'Always compare signatures with a constant-time function — a plain === leaks timing information that can recover the expected value byte by byte. Include a timestamp in the signed payload to prevent replay.',
  },
}

export const bearerToken: Generator = {
  slug: 'bearer-token',
  name: 'Bearer Token',
  seoName: 'Bearer Token Generator',
  category: 'jwt',
  blurb: 'URL-safe opaque token for Authorization headers.',
  keywords: ['bearer', 'token', 'authorization', 'session', 'opaque'],
  envKey: 'BEARER_TOKEN',
  fields: [{ kind: 'slider', key: 'bytes', label: 'Size', min: 16, max: 64, default: 32, ticks: [16, 32, 48, 64], unit: 'bytes' }],
  generate: (o) => {
    const size = num(o, 'bytes', 32)
    return {
      outputs: [{ value: toBase64Url(randomBytes(size)) }],
      entropyBits: byteBits(size),
      meta: [{ label: 'Encoding', value: 'base64url, unpadded' }],
    }
  },
  explainer: {
    what: 'Random bytes in base64url — safe in URLs, headers, and cookies without escaping.',
    why: 'An opaque token is often better than a JWT for sessions: it can be revoked instantly server-side, carries no parseable claims, and cannot be affected by algorithm-confusion attacks.',
  },
}

export const jwtGenerators = [jwtSecret, apiKey, webhookSecret, bearerToken]

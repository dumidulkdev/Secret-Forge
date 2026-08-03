/**
 * Framework secrets. Each emits the byte count, alphabet, and prefix that its
 * framework actually expects — a generic "32 random chars" is wrong for most
 * of these and will either be rejected or silently weaken the framework.
 */
import { randomBytes, randomString } from '@/lib/random'
import { byteBits, bits } from '@/lib/entropy'
import { toHex, toBase64 } from '@/lib/encoding'
import { DJANGO_CHARS } from '@/lib/charsets'
import type { Generator } from './types'

export const djangoSecret: Generator = {
  slug: 'django-secret-key',
  name: 'Django SECRET_KEY',
  seoName: 'Django SECRET_KEY Generator',
  category: 'frameworks',
  blurb: '50 characters from Django’s own alphabet.',
  keywords: ['django', 'python', 'secret_key', 'settings'],
  envKey: 'DJANGO_SECRET_KEY',
  fields: [],
  generate: () => ({
    outputs: [{ value: randomString(50, DJANGO_CHARS) }],
    entropyBits: bits(50, DJANGO_CHARS.length),
    meta: [
      { label: 'Length', value: '50 chars' },
      { label: 'Alphabet', value: `${DJANGO_CHARS.length} chars` },
    ],
  }),
  explainer: {
    what: 'Matches django.core.management.utils.get_random_secret_key(): 50 characters from Django’s 50-character alphabet.',
    why: 'SECRET_KEY signs sessions, password-reset tokens, and CSRF tokens. Rotating it logs out every user and invalidates outstanding reset links.',
    docsUrl: 'https://docs.djangoproject.com/en/stable/ref/settings/#secret-key',
  },
}

export const railsSecret: Generator = {
  slug: 'rails-secret-key-base',
  name: 'Rails secret_key_base',
  seoName: 'Rails secret_key_base Generator',
  category: 'frameworks',
  blurb: '128 hex characters, as `rails secret` produces.',
  keywords: ['rails', 'ruby', 'secret_key_base', 'credentials'],
  envKey: 'SECRET_KEY_BASE',
  fields: [],
  generate: () => ({
    outputs: [{ value: toHex(randomBytes(64)), wrap: true }],
    entropyBits: byteBits(64),
    meta: [
      { label: 'Length', value: '128 hex chars' },
      { label: 'Entropy', value: '64 bytes' },
    ],
  }),
  explainer: {
    what: 'Matches `rails secret` — 64 random bytes rendered as 128 lowercase hex characters.',
    why: 'Rails derives every other key from this one via a KDF, so it protects encrypted cookies, Active Record encryption, and message verifiers at once. Keep it in credentials or the environment, never in source.',
    docsUrl: 'https://guides.rubyonrails.org/security.html',
  },
}

export const laravelKey: Generator = {
  slug: 'laravel-app-key',
  name: 'Laravel APP_KEY',
  seoName: 'Laravel APP_KEY Generator',
  category: 'frameworks',
  blurb: '`base64:` prefix plus 32 bytes — the prefix is required.',
  keywords: ['laravel', 'php', 'app_key', 'artisan'],
  envKey: 'APP_KEY',
  fields: [],
  generate: () => ({
    outputs: [{ value: `base64:${toBase64(randomBytes(32))}` }],
    entropyBits: byteBits(32),
    meta: [
      { label: 'Cipher', value: 'AES-256-CBC' },
      { label: 'Key', value: '32 bytes' },
    ],
  }),
  explainer: {
    what: 'Matches `php artisan key:generate` — the literal string "base64:" followed by 32 base64-encoded random bytes.',
    why: 'The prefix is not decoration: Laravel’s Encrypter checks for it to decide whether to base64-decode. Omit it and you get a 44-byte key where AES-256 wants 32, and encryption fails.',
    docsUrl: 'https://laravel.com/docs/encryption',
  },
}

export const authSecret: Generator = {
  slug: 'auth-secret',
  name: 'Auth.js / NextAuth AUTH_SECRET',
  seoName: 'NextAuth AUTH_SECRET Generator',
  category: 'frameworks',
  blurb: '32 bytes base64, as `npx auth secret` emits.',
  keywords: ['nextauth', 'authjs', 'next-auth', 'auth_secret', 'nextauth_secret', 'next.js'],
  envKey: 'AUTH_SECRET',
  fields: [],
  generate: () => ({
    outputs: [{ value: toBase64(randomBytes(32)) }],
    entropyBits: byteBits(32),
    meta: [{ label: 'Size', value: '32 bytes' }],
  }),
  explainer: {
    what: 'Matches `npx auth secret` — 32 random bytes in standard base64.',
    why: 'Auth.js uses this to encrypt the JWE session cookie and hash verification tokens. In v5 the variable is AUTH_SECRET; v4 called it NEXTAUTH_SECRET. The same value works for both.',
    docsUrl: 'https://authjs.dev/getting-started/deployment',
  },
}

export const flaskSecret: Generator = {
  slug: 'flask-secret-key',
  name: 'Flask SECRET_KEY',
  seoName: 'Flask SECRET_KEY Generator',
  category: 'frameworks',
  blurb: '32 bytes hex, matching `secrets.token_hex(32)`.',
  keywords: ['flask', 'python', 'secret_key', 'session'],
  envKey: 'FLASK_SECRET_KEY',
  fields: [],
  generate: () => ({
    outputs: [{ value: toHex(randomBytes(32)) }],
    entropyBits: byteBits(32),
    meta: [{ label: 'Length', value: '64 hex chars' }],
  }),
  explainer: {
    what: 'Equivalent to Python’s `secrets.token_hex(32)`.',
    why: 'Flask signs session cookies with this — it does not encrypt them. Session contents are readable by the client in plaintext; the signature only stops tampering. Never put anything confidential in the session.',
    docsUrl: 'https://flask.palletsprojects.com/en/stable/config/#SECRET_KEY',
  },
}

export const symfonySecret: Generator = {
  slug: 'symfony-app-secret',
  name: 'Symfony APP_SECRET',
  seoName: 'Symfony APP_SECRET Generator',
  category: 'frameworks',
  blurb: '32 hex characters, the Symfony Flex default shape.',
  keywords: ['symfony', 'php', 'app_secret'],
  envKey: 'APP_SECRET',
  fields: [],
  generate: () => ({
    outputs: [{ value: toHex(randomBytes(16)) }],
    entropyBits: byteBits(16),
    meta: [{ label: 'Length', value: '32 hex chars' }],
  }),
  explainer: {
    what: 'Matches the 32-hex-character value Symfony Flex writes into .env on install.',
    why: 'Used for CSRF tokens, signed URIs, and remember-me cookies. 128 bits is the framework default; nothing in Symfony reads a longer value differently, but a longer one is harmless if you prefer margin.',
    docsUrl: 'https://symfony.com/doc/current/reference/configuration/framework.html#secret',
  },
}

export const phoenixSecret: Generator = {
  slug: 'phoenix-secret-key-base',
  name: 'Phoenix secret_key_base',
  seoName: 'Phoenix secret_key_base Generator',
  category: 'frameworks',
  blurb: '64 bytes base64, as `mix phx.gen.secret` produces.',
  keywords: ['phoenix', 'elixir', 'secret_key_base', 'mix'],
  envKey: 'SECRET_KEY_BASE',
  fields: [],
  generate: () => ({
    outputs: [{ value: toBase64(randomBytes(64)), wrap: true }],
    entropyBits: byteBits(64),
    meta: [{ label: 'Size', value: '64 bytes' }],
  }),
  explainer: {
    what: 'Matches `mix phx.gen.secret` — 64 random bytes, base64-encoded.',
    why: 'Phoenix signs and encrypts session cookies and LiveView payloads with keys derived from this value. It must be identical across every node in a cluster or sessions will break on failover.',
    docsUrl: 'https://hexdocs.pm/phoenix/deployment.html',
  },
}

export const frameworkGenerators = [
  djangoSecret,
  railsSecret,
  laravelKey,
  authSecret,
  flaskSecret,
  symfonySecret,
  phoenixSecret,
]

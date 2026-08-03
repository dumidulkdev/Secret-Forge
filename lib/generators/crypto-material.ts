import { randomBytes } from '@/lib/random'
import { byteBits } from '@/lib/entropy'
import { toHex, toBase64, allEncodings, toPem, toOpenSshEd25519 } from '@/lib/encoding'
import type { Generator, Result } from './types'
import { num, str } from './types'

export const randomBytesGen: Generator = {
  slug: 'random-bytes',
  name: 'Random Bytes',
  seoName: 'Random Bytes Generator (Hex, Base64)',
  category: 'crypto',
  blurb: 'Raw CSPRNG output in every encoding you might need.',
  keywords: ['random', 'bytes', 'hex', 'base64', 'entropy', 'nonce'],
  fields: [
    { kind: 'slider', key: 'bytes', label: 'Size', min: 8, max: 512, default: 32, ticks: [8, 16, 32, 64, 128, 256, 512], unit: 'bytes' },
  ],
  generate: (o) => {
    const size = num(o, 'bytes', 32)
    const b = randomBytes(size)
    const enc = allEncodings(b)
    return {
      outputs: [{ value: enc.hex, encodings: enc, wrap: true }],
      entropyBits: byteBits(size),
      meta: [{ label: 'Size', value: `${size} bytes` }],
    }
  },
  explainer: {
    what: 'Bytes straight from crypto.getRandomValues, rendered in hex, base64, base64url, and as a C array.',
    why: 'The underlying bytes are identical across every tab — only the text encoding differs. Decode before use; do not treat the hex string itself as a 64-byte key.',
  },
}

export const aesKey: Generator = {
  slug: 'aes-key',
  name: 'AES Key + IV',
  seoName: 'AES Key Generator (128/192/256-bit)',
  category: 'crypto',
  blurb: 'Symmetric key with a matching initialization vector.',
  keywords: ['aes', 'encryption', 'symmetric', 'iv', 'gcm', 'cbc'],
  fields: [
    {
      kind: 'select',
      key: 'size',
      label: 'Key size',
      default: '256',
      options: [
        { value: '128', label: 'AES-128' },
        { value: '192', label: 'AES-192' },
        { value: '256', label: 'AES-256' },
      ],
    },
    {
      kind: 'select',
      key: 'mode',
      label: 'Mode',
      default: 'gcm',
      options: [
        { value: 'gcm', label: 'GCM · 12-byte IV' },
        { value: 'cbc', label: 'CBC · 16-byte IV' },
      ],
    },
    {
      kind: 'select',
      key: 'fmt',
      label: 'Format',
      default: 'hex',
      options: [
        { value: 'hex', label: 'hex' },
        { value: 'base64', label: 'base64' },
      ],
    },
  ],
  generate: (o) => {
    const keyBits = parseInt(str(o, 'size', '256'), 10)
    const mode = str(o, 'mode', 'gcm')
    const ivBytes = mode === 'gcm' ? 12 : 16
    const fmt = str(o, 'fmt', 'hex')
    const enc = (b: Uint8Array) => (fmt === 'base64' ? toBase64(b) : toHex(b))

    return {
      outputs: [
        { label: 'Key', value: enc(randomBytes(keyBits / 8)) },
        { label: 'IV / Nonce', value: enc(randomBytes(ivBytes)) },
      ],
      entropyBits: keyBits,
      meta: [
        { label: 'Cipher', value: `AES-${keyBits}-${mode.toUpperCase()}` },
        { label: 'IV', value: `${ivBytes} bytes` },
      ],
      warning:
        mode === 'gcm'
          ? 'Never reuse a GCM nonce with the same key — a single repeat leaks the authentication key and reveals the XOR of both plaintexts. Generate a fresh IV per message.'
          : 'CBC provides no authentication. Pair it with an HMAC over the ciphertext, or use GCM instead.',
    }
  },
  explainer: {
    what: 'An AES key and a correctly sized IV for your chosen mode, generated independently.',
    why: 'The IV is not a secret and can be stored alongside the ciphertext — but for GCM it must be unique per message under the same key. The key here is for storage; a key derived from a user password should come from a KDF instead.',
  },
}

export const hmacKey: Generator = {
  slug: 'hmac-key',
  name: 'HMAC Key',
  seoName: 'HMAC Key Generator',
  category: 'crypto',
  blurb: 'Sized to the hash function’s block, not its output.',
  keywords: ['hmac', 'mac', 'sha256', 'integrity', 'signing'],
  fields: [
    {
      kind: 'select',
      key: 'hash',
      label: 'Hash',
      default: 'SHA-256',
      options: [
        { value: 'SHA-256', label: 'SHA-256 · 64-byte block' },
        { value: 'SHA-384', label: 'SHA-384 · 128-byte block' },
        { value: 'SHA-512', label: 'SHA-512 · 128-byte block' },
      ],
    },
    {
      kind: 'select',
      key: 'fmt',
      label: 'Format',
      default: 'hex',
      options: [
        { value: 'hex', label: 'hex' },
        { value: 'base64', label: 'base64' },
      ],
    },
  ],
  generate: (o) => {
    const hash = str(o, 'hash', 'SHA-256')
    const blockSize = hash === 'SHA-256' ? 64 : 128
    const b = randomBytes(blockSize)
    return {
      outputs: [{ value: str(o, 'fmt', 'hex') === 'base64' ? toBase64(b) : toHex(b), wrap: true }],
      entropyBits: byteBits(blockSize),
      meta: [
        { label: 'Hash', value: hash },
        { label: 'Key', value: `${blockSize} bytes` },
      ],
    }
  },
  explainer: {
    what: 'A key exactly one hash block long — 64 bytes for SHA-256, 128 for SHA-384/512.',
    why: 'HMAC hashes any key longer than the block size down before use, so going beyond the block adds nothing. Matching it exactly avoids that extra compression and gives the maximum useful key.',
    docsUrl: 'https://datatracker.ietf.org/doc/html/rfc2104',
  },
}

export const salt: Generator = {
  slug: 'salt',
  name: 'Salt',
  seoName: 'Cryptographic Salt Generator',
  category: 'crypto',
  blurb: 'Per-record salt for password hashing.',
  keywords: ['salt', 'hash', 'bcrypt', 'argon2', 'pbkdf2'],
  fields: [
    { kind: 'slider', key: 'bytes', label: 'Size', min: 8, max: 64, default: 16, ticks: [8, 16, 32, 64], unit: 'bytes' },
    {
      kind: 'select',
      key: 'fmt',
      label: 'Format',
      default: 'hex',
      options: [
        { value: 'hex', label: 'hex' },
        { value: 'base64', label: 'base64' },
      ],
    },
  ],
  generate: (o) => {
    const size = num(o, 'bytes', 16)
    const b = randomBytes(size)
    return {
      outputs: [{ value: str(o, 'fmt', 'hex') === 'base64' ? toBase64(b) : toHex(b) }],
      entropyBits: byteBits(size),
      meta: [{ label: 'Size', value: `${size} bytes` }],
      warning: size < 16 ? 'NIST SP 800-132 recommends at least 16 bytes.' : undefined,
    }
  },
  explainer: {
    what: 'Random bytes to prepend to a password before hashing. Not secret — stored in plaintext beside the hash.',
    why: 'A unique salt per record is what defeats rainbow tables and stops identical passwords producing identical hashes. Modern password hashers (bcrypt, argon2) generate and embed their own salt, so you rarely need this manually.',
  },
}

/* ── Asymmetric keypairs ─────────────────────────────────────────────── */

async function exportPair(pair: CryptoKeyPair, pubLabel = 'PUBLIC KEY'): Promise<{ pub: ArrayBuffer; priv: ArrayBuffer }> {
  const [pub, priv] = await Promise.all([
    crypto.subtle.exportKey('spki', pair.publicKey),
    crypto.subtle.exportKey('pkcs8', pair.privateKey),
  ])
  return { pub, priv }
}

function pemOutputs(pub: ArrayBuffer, priv: ArrayBuffer): Result['outputs'] {
  return [
    { label: 'Public key (SPKI)', value: toPem(pub, 'PUBLIC KEY'), wrap: true },
    { label: 'Private key (PKCS#8)', value: toPem(priv, 'PRIVATE KEY'), wrap: true },
  ]
}

const UNSUPPORTED = (name: string): Result => ({
  outputs: [{ value: '' }],
  warning: `${name} is not supported by this browser's Web Crypto implementation. Try the current version of Chrome, Edge, Firefox, or Safari.`,
  entropyNote: 'unavailable',
})

export const rsaKeypair: Generator = {
  slug: 'rsa-keypair',
  name: 'RSA Keypair',
  seoName: 'RSA Key Pair Generator (2048/4096)',
  category: 'crypto',
  blurb: 'RSA-2048/3072/4096 in PEM. Slow at 4096.',
  keywords: ['rsa', 'keypair', 'pem', 'public key', 'private key', 'rs256'],
  slow: true,
  fields: [
    {
      kind: 'select',
      key: 'size',
      label: 'Modulus',
      default: '2048',
      options: [
        { value: '2048', label: 'RSA-2048 · fast' },
        { value: '3072', label: 'RSA-3072' },
        { value: '4096', label: 'RSA-4096 · slow, up to ~15s' },
      ],
    },
  ],
  generate: async (o) => {
    const modulusLength = parseInt(str(o, 'size', '2048'), 10)
    const pair = (await crypto.subtle.generateKey(
      {
        name: 'RSASSA-PKCS1-v1_5',
        modulusLength,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      true,
      ['sign', 'verify'],
    )) as CryptoKeyPair
    const { pub, priv } = await exportPair(pair)
    return {
      outputs: pemOutputs(pub, priv),
      meta: [
        { label: 'Algorithm', value: `RSA-${modulusLength}` },
        { label: 'Exponent', value: '65537' },
        { label: 'Strength', value: modulusLength === 2048 ? '~112-bit' : modulusLength === 3072 ? '~128-bit' : '~152-bit' },
      ],
      entropyNote: 'security level, not key bits',
      warning: 'The private key is generated in this tab and never leaves it. Save it before navigating away — it cannot be recovered.',
    }
  },
  explainer: {
    what: 'An RSA signing keypair from Web Crypto, exported as SPKI and PKCS#8 PEM.',
    why: 'RSA-2048 gives roughly 112-bit security, 3072 about 128-bit. Key size is not security level — doubling the modulus adds far less than doubling the strength, which is why elliptic curves are preferred for new systems.',
  },
}

export const ecdsaKeypair: Generator = {
  slug: 'ecdsa-keypair',
  name: 'ECDSA Keypair',
  seoName: 'ECDSA Key Pair Generator',
  category: 'crypto',
  blurb: 'NIST P-256/384/521 signing keys in PEM.',
  keywords: ['ecdsa', 'ec', 'p-256', 'elliptic', 'keypair', 'es256'],
  slow: true,
  fields: [
    {
      kind: 'select',
      key: 'curve',
      label: 'Curve',
      default: 'P-256',
      options: [
        { value: 'P-256', label: 'P-256 · ~128-bit' },
        { value: 'P-384', label: 'P-384 · ~192-bit' },
        { value: 'P-521', label: 'P-521 · ~256-bit' },
      ],
    },
  ],
  generate: async (o) => {
    const namedCurve = str(o, 'curve', 'P-256')
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve }, true, ['sign', 'verify'])) as CryptoKeyPair
    const { pub, priv } = await exportPair(pair)
    return {
      outputs: pemOutputs(pub, priv),
      meta: [
        { label: 'Curve', value: namedCurve },
        { label: 'Strength', value: namedCurve === 'P-256' ? '~128-bit' : namedCurve === 'P-384' ? '~192-bit' : '~256-bit' },
      ],
      entropyNote: 'security level, not key bits',
      warning: 'Save the private key before navigating away — it cannot be recovered.',
    }
  },
  explainer: {
    what: 'An elliptic-curve signing keypair on a NIST prime curve, exported as PEM.',
    why: 'P-256 matches AES-128 in strength with keys an order of magnitude smaller than equivalent RSA, and generates in milliseconds rather than seconds. ECDSA needs a unique random nonce per signature — reusing one exposes the private key.',
  },
}

export const ed25519Keypair: Generator = {
  slug: 'ed25519-keypair',
  name: 'Ed25519 Keypair',
  seoName: 'Ed25519 Key Pair Generator',
  category: 'crypto',
  blurb: 'Modern signing keypair, PEM plus OpenSSH format.',
  keywords: ['ed25519', 'eddsa', 'ssh', 'keypair', 'signing'],
  slow: true,
  fields: [{ kind: 'text', key: 'comment', label: 'SSH comment', default: 'secret-forge', maxLength: 40 }],
  generate: async (o) => {
    let pair: CryptoKeyPair
    try {
      pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair
    } catch {
      // Ed25519 in WebCrypto is recent; degrade with a clear message rather than
      // shipping a JS implementation, which would be a far larger trust surface.
      return UNSUPPORTED('Ed25519')
    }
    const { pub, priv } = await exportPair(pair)
    return {
      outputs: [
        { label: 'Public key (OpenSSH)', value: toOpenSshEd25519(pub, str(o, 'comment', 'secret-forge')), wrap: true },
        { label: 'Public key (PEM)', value: toPem(pub, 'PUBLIC KEY'), wrap: true },
        { label: 'Private key (PKCS#8)', value: toPem(priv, 'PRIVATE KEY'), wrap: true },
      ],
      meta: [
        { label: 'Algorithm', value: 'Ed25519' },
        { label: 'Strength', value: '~128-bit' },
      ],
      entropyNote: 'security level, not key bits',
      warning: 'The OpenSSH line is a public key for authorized_keys. The PKCS#8 block is the private key — it is not in OpenSSH private format and needs conversion for ~/.ssh use.',
    }
  },
  explainer: {
    what: 'An Ed25519 keypair exported three ways: OpenSSH public-key line, SPKI PEM, and PKCS#8 PEM.',
    why: 'Ed25519 uses deterministic nonces, so it avoids the catastrophic nonce-reuse failure mode of ECDSA. Keys are 32 bytes and signatures 64 — small enough to paste anywhere.',
  },
}

export const x25519Keypair: Generator = {
  slug: 'x25519-keypair',
  name: 'X25519 Keypair',
  seoName: 'X25519 Key Pair Generator',
  category: 'crypto',
  blurb: 'Key-agreement pair for ECDH, not signing.',
  keywords: ['x25519', 'ecdh', 'key exchange', 'diffie-hellman', 'agreement'],
  slow: true,
  fields: [],
  generate: async () => {
    let pair: CryptoKeyPair
    try {
      pair = (await crypto.subtle.generateKey({ name: 'X25519' }, true, ['deriveKey', 'deriveBits'])) as CryptoKeyPair
    } catch {
      return UNSUPPORTED('X25519')
    }
    const { pub, priv } = await exportPair(pair)
    return {
      outputs: pemOutputs(pub, priv),
      meta: [
        { label: 'Algorithm', value: 'X25519' },
        { label: 'Use', value: 'ECDH only' },
      ],
      entropyNote: 'security level, not key bits',
      warning: 'For key agreement only. X25519 cannot produce signatures — use Ed25519 for that.',
    }
  },
  explainer: {
    what: 'A Curve25519 keypair for Elliptic Curve Diffie-Hellman key agreement.',
    why: 'Two parties exchange public keys and independently derive the same shared secret without transmitting it. Always run the raw ECDH output through a KDF such as HKDF before using it as a key.',
  },
}

export const cryptoGenerators = [
  randomBytesGen,
  aesKey,
  hmacKey,
  salt,
  ed25519Keypair,
  x25519Keypair,
  ecdsaKeypair,
  rsaKeypair,
]

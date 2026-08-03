/** JWT asymmetric signing keypairs — RS256 and ES256, in JWT-specific framing. */
import { toPem } from '@/lib/encoding'
import type { Generator, Result } from './types'
import { str } from './types'

async function pemPair(algo: RsaHashedKeyGenParams | EcKeyGenParams): Promise<{ pub: string; priv: string }> {
  const pair = (await crypto.subtle.generateKey(algo, true, ['sign', 'verify'])) as CryptoKeyPair
  const [pub, priv] = await Promise.all([
    crypto.subtle.exportKey('spki', pair.publicKey),
    crypto.subtle.exportKey('pkcs8', pair.privateKey),
  ])
  return { pub: toPem(pub, 'PUBLIC KEY'), priv: toPem(priv, 'PRIVATE KEY') }
}

function outputs(pub: string, priv: string): Result['outputs'] {
  return [
    { label: 'Private key — signing', value: priv, wrap: true },
    { label: 'Public key — verification', value: pub, wrap: true },
  ]
}

export const jwtRs256: Generator = {
  slug: 'jwt-rs256-keypair',
  name: 'JWT RS256 Keypair',
  seoName: 'RS256 Key Pair Generator for JWT',
  category: 'jwt',
  blurb: 'RSA signing pair for asymmetric JWT verification.',
  keywords: ['jwt', 'rs256', 'rsa', 'keypair', 'asymmetric', 'jwks'],
  slow: true,
  fields: [
    {
      kind: 'select',
      key: 'size',
      label: 'Modulus',
      default: '2048',
      options: [
        { value: '2048', label: 'RSA-2048 · fast' },
        { value: '4096', label: 'RSA-4096 · slow, up to ~15s' },
      ],
    },
  ],
  generate: async (o) => {
    const modulusLength = parseInt(str(o, 'size', '2048'), 10)
    const { pub, priv } = await pemPair({
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    })
    return {
      outputs: outputs(pub, priv),
      meta: [
        { label: 'Algorithm', value: 'RS256' },
        { label: 'Modulus', value: `${modulusLength} bits` },
      ],
      entropyNote: 'asymmetric — see key size',
      warning: 'Save the private key now — it is held only in this tab and cannot be recovered after you navigate away.',
    }
  },
  explainer: {
    what: 'An RSA keypair for RS256-signed JWTs: sign with the private key, distribute the public key for verification.',
    why: 'Asymmetric signing means verifiers never hold signing capability — the reason to prefer RS256 over HS256 across service boundaries. Pin the expected algorithm when verifying; accepting the token header’s "alg" field enables algorithm-confusion attacks.',
  },
}

export const jwtEs256: Generator = {
  slug: 'jwt-es256-keypair',
  name: 'JWT ES256 Keypair',
  seoName: 'ES256 Key Pair Generator for JWT',
  category: 'jwt',
  blurb: 'P-256 signing pair — smaller and faster than RS256.',
  keywords: ['jwt', 'es256', 'ecdsa', 'p-256', 'keypair', 'asymmetric'],
  slow: true,
  fields: [],
  generate: async () => {
    const { pub, priv } = await pemPair({ name: 'ECDSA', namedCurve: 'P-256' })
    return {
      outputs: outputs(pub, priv),
      meta: [
        { label: 'Algorithm', value: 'ES256' },
        { label: 'Curve', value: 'P-256' },
      ],
      entropyNote: '~128-bit security',
      warning: 'Save the private key now — it cannot be recovered after you navigate away.',
    }
  },
  explainer: {
    what: 'An ECDSA P-256 keypair for ES256-signed JWTs, exported as PEM.',
    why: 'ES256 gives the same security as RS256 at roughly a tenth the key size and generates instantly, which keeps JWKS endpoints small. Support is slightly less universal than RS256 in older libraries.',
  },
}

export const jwtKeypairGenerators = [jwtRs256, jwtEs256]

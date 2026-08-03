/** Byte <-> text encodings. All pure, all synchronous, no dependencies. */

const HEX = '0123456789abcdef'

export function toHex(b: Uint8Array): string {
  let s = ''
  for (const x of b) s += HEX[x >> 4] + HEX[x & 15]
  return s
}

export function toHexUpper(b: Uint8Array): string {
  return toHex(b).toUpperCase()
}

export function toBase64(b: Uint8Array): string {
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s)
}

/** RFC 4648 §5 — URL-safe, unpadded. */
export function toBase64Url(b: Uint8Array): string {
  return toBase64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

/** RFC 4648 §6. Padded — Google Authenticator tolerates both, spec wants padding. */
export function toBase32(b: Uint8Array): string {
  let bitsAcc = 0
  let value = 0
  let out = ''
  for (const byte of b) {
    value = (value << 8) | byte
    bitsAcc += 8
    while (bitsAcc >= 5) {
      out += B32[(value >>> (bitsAcc - 5)) & 31]
      bitsAcc -= 5
    }
  }
  if (bitsAcc > 0) out += B32[(value << (5 - bitsAcc)) & 31]
  while (out.length % 8 !== 0) out += '='
  return out
}

/** C-style byte array literal, for embedding keys in native code. */
export function toCArray(b: Uint8Array, name = 'key'): string {
  const lines: string[] = []
  for (let i = 0; i < b.length; i += 12) {
    const chunk = Array.from(b.subarray(i, i + 12))
      .map((x) => `0x${HEX[x >> 4]}${HEX[x & 15]}`)
      .join(', ')
    lines.push('    ' + chunk + (i + 12 < b.length ? ',' : ''))
  }
  return `static const uint8_t ${name}[${b.length}] = {\n${lines.join('\n')}\n};`
}

/** Every encoding of the same bytes — feeds the output tab switcher. */
export function allEncodings(b: Uint8Array): Record<string, string> {
  return {
    hex: toHex(b),
    base64: toBase64(b),
    base64url: toBase64Url(b),
    'c-array': toCArray(b),
  }
}

/* ── PEM ─────────────────────────────────────────────────────────────── */

export function toPem(der: ArrayBuffer, label: string): string {
  const b64 = toBase64(new Uint8Array(der))
  const lines = b64.match(/.{1,64}/g) ?? []
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`
}

/* ── OpenSSH public key ──────────────────────────────────────────────── */

function sshString(data: Uint8Array): Uint8Array {
  const out = new Uint8Array(4 + data.length)
  new DataView(out.buffer).setUint32(0, data.length, false) // big-endian length prefix
  out.set(data, 4)
  return out
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(total)
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

/**
 * RFC 8709 ssh-ed25519 public key blob.
 *
 * WebCrypto exports Ed25519 SPKI; the raw 32-byte point is the tail of that
 * DER structure. Rather than pull in an ASN.1 parser we take the last 32
 * bytes, which is well-defined for this fixed-shape SPKI (12-byte prefix).
 */
export function toOpenSshEd25519(spki: ArrayBuffer, comment = 'secret-forge'): string {
  const bytes = new Uint8Array(spki)
  const raw = bytes.subarray(bytes.length - 32)
  const enc = new TextEncoder()
  const blob = concat(sshString(enc.encode('ssh-ed25519')), sshString(raw))
  return `ssh-ed25519 ${toBase64(blob)} ${comment}`
}

/* ── Formatting helpers ──────────────────────────────────────────────── */

/** `abcd-efgh-ijkl` — recovery codes, licence keys. */
export function groupChars(s: string, size: number, sep = '-'): string {
  const re = new RegExp(`.{1,${size}}`, 'g')
  return (s.match(re) ?? []).join(sep)
}

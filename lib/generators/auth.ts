import { randomBytes, randomString, randomStringRequiring } from '@/lib/random'
import { byteBits, bits } from '@/lib/entropy'
import { toBase32, groupChars } from '@/lib/encoding'
import { LOWER, UPPER, DIGITS, ALNUM, strip, AMBIGUOUS } from '@/lib/charsets'
import type { Generator } from './types'
import { num, str, bool } from './types'

export const totpSecret: Generator = {
  slug: 'totp-secret',
  name: 'TOTP Secret',
  seoName: 'TOTP Secret Generator (2FA QR Code)',
  category: 'auth',
  blurb: 'Base32 seed with otpauth:// URI and scannable QR.',
  keywords: ['totp', '2fa', 'mfa', 'otp', 'authenticator', 'google authenticator', 'qr'],
  envKey: 'TOTP_SECRET',
  fields: [
    { kind: 'text', key: 'issuer', label: 'Issuer', default: 'Example', maxLength: 32 },
    { kind: 'text', key: 'account', label: 'Account', default: 'user@example.com', maxLength: 48 },
    {
      kind: 'select',
      key: 'bytes',
      label: 'Secret size',
      default: '20',
      options: [
        { value: '10', label: '10 bytes · 16 chars' },
        { value: '20', label: '20 bytes · 32 chars (RFC default)' },
        { value: '32', label: '32 bytes · 52 chars' },
      ],
    },
  ],
  generate: (o) => {
    const size = parseInt(str(o, 'bytes', '20'), 10)
    const secret = toBase32(randomBytes(size)).replace(/=/g, '')
    const issuer = str(o, 'issuer', 'Example') || 'Example'
    const account = str(o, 'account', 'user@example.com') || 'user'
    const uri =
      `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}` +
      `?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`

    return {
      outputs: [
        { label: 'Secret (base32)', value: secret },
        { label: 'otpauth URI', value: uri, wrap: true, qr: uri },
      ],
      entropyBits: byteBits(size),
      meta: [
        { label: 'Algorithm', value: 'SHA1 · 6 digits · 30s' },
        { label: 'Size', value: `${size} bytes` },
      ],
      warning: 'Padding is stripped — most authenticator apps reject "=" characters in a manually typed secret.',
    }
  },
  explainer: {
    what: 'A base32 shared secret plus the otpauth:// URI that authenticator apps read from a QR code.',
    why: 'SHA1, 6 digits, and a 30-second period are hardcoded because virtually every authenticator app ignores other values — a "more secure" SHA256 TOTP often silently fails to validate. RFC 6238 recommends 20 bytes.',
    docsUrl: 'https://datatracker.ietf.org/doc/html/rfc6238',
  },
}

export const recoveryCodes: Generator = {
  slug: 'recovery-codes',
  name: 'Recovery Codes',
  seoName: 'Backup Recovery Codes Generator',
  category: 'auth',
  blurb: 'Single-use backup codes in a readable grouped format.',
  keywords: ['recovery', 'backup codes', '2fa', 'mfa', 'break glass'],
  fields: [
    {
      kind: 'select',
      key: 'count',
      label: 'How many',
      default: '10',
      options: [
        { value: '8', label: '8 codes' },
        { value: '10', label: '10 codes' },
        { value: '16', label: '16 codes' },
      ],
    },
    {
      kind: 'select',
      key: 'format',
      label: 'Format',
      default: 'grouped',
      options: [
        { value: 'grouped', label: 'xxxxx-xxxxx' },
        { value: 'plain', label: 'unbroken' },
        { value: 'numeric', label: 'digits only' },
      ],
    },
  ],
  generate: (o) => {
    const count = parseInt(str(o, 'count', '10'), 10)
    const format = str(o, 'format', 'grouped')
    // Exclude look-alikes: these get transcribed by hand, off a printout.
    const charset = format === 'numeric' ? DIGITS : strip(LOWER + DIGITS, AMBIGUOUS)
    const len = format === 'numeric' ? 10 : 10

    const codes: string[] = []
    for (let i = 0; i < count; i++) {
      const raw = randomString(len, charset)
      codes.push(format === 'grouped' ? groupChars(raw, 5) : raw)
    }

    return {
      outputs: [{ value: codes.join('\n'), wrap: true }],
      entropyBits: bits(len, charset.length),
      meta: [
        { label: 'Codes', value: String(count) },
        { label: 'Each', value: `${bits(len, charset.length).toFixed(0)} bits` },
      ],
      entropyNote: 'per code',
      warning: 'Store hashed, like passwords, and invalidate each code on use. Anyone with one code can bypass MFA entirely.',
    }
  },
  explainer: {
    what: 'A set of independent single-use codes, drawn from an alphabet with look-alike characters removed.',
    why: 'These are transcribed by hand from a printout, so Il1O0 exclusions matter more than raw density. Each code must be single-use — a reusable recovery code is a permanent MFA bypass.',
  },
}

export const basicAuth: Generator = {
  slug: 'basic-auth',
  name: 'Basic Auth Credentials',
  seoName: 'Basic Auth Generator (htpasswd)',
  category: 'auth',
  blurb: 'Username, password, and a ready htpasswd line.',
  keywords: ['basic auth', 'htpasswd', 'nginx', 'apache', 'credentials'],
  fields: [
    { kind: 'text', key: 'username', label: 'Username', default: 'admin', maxLength: 32 },
    { kind: 'slider', key: 'length', label: 'Password length', min: 16, max: 64, default: 24, ticks: [16, 24, 32, 64] },
  ],
  generate: (o) => {
    const username = str(o, 'username', 'admin') || 'admin'
    const length = num(o, 'length', 24)
    // Alphanumeric only: this lands in config files, shell commands, and URLs.
    const password = randomStringRequiring(length, [LOWER, UPPER, DIGITS])
    return {
      outputs: [
        { label: 'Username', value: username },
        { label: 'Password', value: password },
        { label: 'Basic header', value: `Authorization: Basic ${btoa(`${username}:${password}`)}`, wrap: true },
      ],
      entropyBits: bits(length, 62),
      entropyApprox: true,
      meta: [{ label: 'Charset', value: 'alphanumeric' }],
      warning: 'Basic auth sends credentials base64-encoded, not encrypted. Only use it over HTTPS. The header above is trivially decodable.',
    }
  },
  explainer: {
    what: 'A credential pair plus the pre-encoded Authorization header. Alphanumeric only, so it survives shell quoting and URL embedding.',
    why: 'Base64 is an encoding, not encryption — anyone who sees the header sees the password. For an htpasswd file you still need to hash the password with bcrypt via `htpasswd -B`; do not paste the plaintext in.',
  },
}

export const wifiPassword: Generator = {
  slug: 'wifi-password',
  name: 'Wi-Fi Passphrase',
  seoName: 'WiFi Password Generator (WPA2/WPA3)',
  category: 'auth',
  blurb: 'WPA2/WPA3 passphrase that routers and QR codes accept.',
  keywords: ['wifi', 'wpa2', 'wpa3', 'psk', 'network', 'router'],
  fields: [
    { kind: 'slider', key: 'length', label: 'Length', min: 12, max: 63, default: 24, ticks: [12, 20, 24, 32, 63] },
    { kind: 'toggle', key: 'safeOnly', label: 'Router-safe characters', default: true, hint: 'Avoids quotes, backslash, semicolon' },
  ],
  generate: (o) => {
    const length = num(o, 'length', 24)
    // WPA2 PSK passphrases are 8-63 printable ASCII. Many router UIs and the
    // Wi-Fi QR format break on quotes, backslash, colon, and semicolon.
    const safe = bool(o, 'safeOnly', true)
    const charset = safe ? ALNUM + '#%*+-=?@_' : ALNUM + '!@#$%^&*()-_=+[]{}<>?.,'
    return {
      outputs: [{ value: randomString(length, charset) }],
      entropyBits: bits(length, charset.length),
      meta: [
        { label: 'Max length', value: '63 (WPA2 PSK)' },
        { label: 'Charset', value: `${charset.length} chars` },
      ],
      warning: length < 20 ? 'WPA2 handshakes can be captured and cracked offline. Use 20 characters or more.' : undefined,
    }
  },
  explainer: {
    what: 'A WPA2/WPA3 pre-shared key within the 8–63 character limit, optionally restricted to characters that do not break router admin pages or Wi-Fi QR codes.',
    why: 'A WPA2 handshake can be captured from the air and attacked offline at full GPU speed, so this needs real length — unlike a PIN, there is no rate limiting to hide behind.',
  },
}

export const authGenerators = [totpSecret, recoveryCodes, basicAuth, wifiPassword]

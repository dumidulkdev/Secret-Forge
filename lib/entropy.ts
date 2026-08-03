/**
 * Entropy math.
 *
 * We generate uniformly, so H = L * log2(N) is exact — not an estimate.
 * Deliberately NOT using zxcvbn: it scores how guessable a *human-chosen*
 * password is (dictionary, keyboard walks, l33t substitution) and materially
 * underreports uniformly random strings. Applying it here would report a
 * weaker number than the truth for output we control the distribution of.
 */

/** Bits for `length` independent draws from an alphabet of `alphabetSize`. */
export function bits(length: number, alphabetSize: number): number {
  if (length <= 0 || alphabetSize <= 1) return 0
  return length * Math.log2(alphabetSize)
}

/** Bits for `n` bytes of raw CSPRNG output. */
export function byteBits(n: number): number {
  return n * 8
}

export type Grade = 'bad' | 'warn' | 'ok'

/** Thresholds are about offline-attack resistance, not password-policy theatre. */
export function grade(b: number): Grade {
  if (b < 64) return 'bad'
  if (b < 128) return 'warn'
  return 'ok'
}

export const GRADE_LABEL: Record<Grade, string> = {
  bad: 'WEAK',
  warn: 'MODERATE',
  ok: 'STRONG',
}

export const GRADE_COLOR: Record<Grade, string> = {
  bad: 'var(--color-bad)',
  warn: 'var(--color-warn)',
  ok: 'var(--color-ok)',
}

/** Attacker models, stated so the crack-time number means something. */
export const ATTACK_RATES = {
  online: { rate: 1e3, label: '10³/s online, throttled' },
  gpu: { rate: 1e12, label: '10¹²/s offline, GPU cluster' },
  nation: { rate: 1e18, label: '10¹⁸/s nation-state' },
} as const

export type AttackModel = keyof typeof ATTACK_RATES

const UNITS: [number, string][] = [
  [1, 'second'],
  [60, 'minute'],
  [3600, 'hour'],
  [86400, 'day'],
  [86400 * 365.25, 'year'],
]

function formatSeconds(s: number): string {
  if (!isFinite(s)) return 'effectively forever'
  if (s < 1) return 'instantly'

  const years = s / (86400 * 365.25)
  if (years >= 1e6) {
    const exp = Math.floor(Math.log10(years))
    const mant = (years / 10 ** exp).toFixed(1)
    return `${mant}×10${superscript(exp)} years`
  }

  let best = UNITS[0]
  for (const u of UNITS) if (s >= u[0]) best = u
  const v = s / best[0]
  const rounded = v >= 10 ? Math.round(v) : Math.round(v * 10) / 10
  return `${rounded.toLocaleString('en-US')} ${best[1]}${rounded === 1 ? '' : 's'}`
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
function superscript(n: number): string {
  return String(n)
    .split('')
    .map((c) => (c === '-' ? '⁻' : SUP[+c] ?? c))
    .join('')
}

/**
 * Expected time to find the secret: half the keyspace at `rate` guesses/sec.
 * Uses log-space arithmetic so 2^512 doesn't become Infinity.
 */
export function crackTime(entropyBits: number, model: AttackModel = 'gpu'): string {
  const { rate } = ATTACK_RATES[model]
  const logSeconds = (entropyBits - 1) * Math.LN2 - Math.log(rate)
  if (logSeconds > Math.log(Number.MAX_VALUE)) {
    const years = (logSeconds - Math.log(86400 * 365.25)) / Math.LN10
    return `10${superscript(Math.round(years))} years`
  }
  return formatSeconds(Math.exp(logSeconds))
}

/** e.g. "164 bits" — always rendered next to the meter; colour is never alone. */
export function formatBits(b: number): string {
  if (b >= 1000) return `${Math.round(b).toLocaleString('en-US')} bits`
  return `${Math.round(b)} bits`
}

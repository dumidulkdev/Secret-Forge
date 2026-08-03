/**
 * CSPRNG primitives. Every random byte in the app originates here.
 *
 * NEVER use Math.random in this directory. The modulo-bias problem below is
 * the reason this file exists at all — a naive `bytes[i] % charset.length`
 * silently skews output and nothing in the UI would reveal it.
 */

/** Raw CSPRNG bytes. Chunked because getRandomValues caps at 65536 bytes. */
export function randomBytes(n: number): Uint8Array {
  if (!Number.isInteger(n) || n < 0) throw new RangeError('randomBytes: n must be a non-negative integer')
  const out = new Uint8Array(n)
  const CHUNK = 65536
  for (let i = 0; i < n; i += CHUNK) {
    crypto.getRandomValues(out.subarray(i, Math.min(i + CHUNK, n)))
  }
  return out
}

/**
 * Uniform integer in [0, max) via rejection sampling.
 *
 * Why not `byte % max`: 256 is not a multiple of most charset sizes. For a
 * 62-char alphabet, 256 = 4*62 + 8, so values 0..7 are reachable 5 ways and
 * 8..61 only 4 ways — the first eight characters land ~25% more often than
 * the rest (~1.6% absolute over-representation each). Discarding the ragged
 * tail of the byte range restores exact uniformity at the cost of an
 * occasional redraw.
 *
 * Scales past 256 by widening to as many bytes as `max` needs.
 */
export function randomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('randomInt: max must be a positive integer')
  if (max === 1) return 0
  if (max > Number.MAX_SAFE_INTEGER) throw new RangeError('randomInt: max too large')

  const bytesNeeded = Math.ceil(Math.log2(max) / 8)
  const range = 256 ** bytesNeeded
  // Largest multiple of `max` that fits in `range`; anything at or above is skewed.
  const limit = range - (range % max)

  for (;;) {
    const b = randomBytes(bytesNeeded)
    let v = 0
    for (let i = 0; i < bytesNeeded; i++) v = v * 256 + b[i]
    if (v < limit) return v % max
  }
}

/** Uniform element of `arr`. */
export function pick<T>(arr: readonly T[]): T {
  if (arr.length === 0) throw new RangeError('pick: empty array')
  return arr[randomInt(arr.length)]
}

/** Uniform character of `charset`. Unicode-safe via array spread. */
export function pickChar(charset: string): string {
  return pick([...charset])
}

/**
 * `length` uniform characters drawn independently from `charset`.
 * Independent draws (not shuffled sampling) — this is what makes the
 * entropy calculation L * log2(N) exact.
 */
export function randomString(length: number, charset: string): string {
  const chars = [...charset]
  if (chars.length === 0) throw new RangeError('randomString: empty charset')
  let out = ''
  for (let i = 0; i < length; i++) out += chars[randomInt(chars.length)]
  return out
}

/** In-place Fisher-Yates with an unbiased index source. */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * Draw `length` chars from the union of `sets`, guaranteeing at least one
 * from each set, then shuffle.
 *
 * Honesty note: this reduces entropy slightly versus free uniform selection,
 * because it excludes all strings lacking any required class. Callers that
 * enable it should report the free-uniform figure as an upper bound — we do
 * exactly that in lib/entropy.ts, which is why this returns the string only.
 */
export function randomStringRequiring(length: number, sets: string[]): string {
  const active = sets.filter((s) => s.length > 0)
  if (active.length === 0) throw new RangeError('randomStringRequiring: no charsets')
  if (length < active.length) {
    // Not enough room for one of each — fall back to plain uniform over the union.
    return randomString(length, active.join(''))
  }
  const union = active.join('')
  const out: string[] = active.map((s) => pickChar(s))
  for (let i = out.length; i < length; i++) out.push(pickChar(union))
  return shuffle(out).join('')
}

/**
 * RNG and entropy tests. Run with `npm test`.
 *
 * The distribution test is the important one: it's what would catch a
 * regression that reintroduced modulo bias, which is invisible in the UI.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomInt, randomString, randomBytes, shuffle, randomStringRequiring } from '../lib/random.ts'
import { bits, crackTime, grade } from '../lib/entropy.ts'
import { toHex, toBase64, toBase64Url, toBase32, groupChars } from '../lib/encoding.ts'
import { WORDS } from '../lib/wordlist/list.ts'

test('randomBytes returns the requested length', () => {
  for (const n of [0, 1, 16, 32, 1000, 70000]) {
    assert.equal(randomBytes(n).length, n)
  }
})

test('randomBytes rejects invalid input', () => {
  assert.throws(() => randomBytes(-1))
  assert.throws(() => randomBytes(1.5))
})

test('randomInt stays in range', () => {
  for (let i = 0; i < 5000; i++) {
    const v = randomInt(62)
    assert.ok(v >= 0 && v < 62, `out of range: ${v}`)
  }
})

test('randomInt(1) is always 0', () => {
  for (let i = 0; i < 100; i++) assert.equal(randomInt(1), 0)
})

test('randomInt handles ranges above 256', () => {
  for (let i = 0; i < 2000; i++) {
    const v = randomInt(7776)
    assert.ok(v >= 0 && v < 7776)
  }
})

/**
 * Chi-square goodness of fit over a 62-symbol alphabet.
 *
 * Modulo bias would over-represent the first 8 symbols by ~25% relative,
 * which at this sample size produces a chi-square in the thousands. The
 * critical value at df=61, p=0.001 is ~112.
 */
test('randomInt is uniform (chi-square, 62 buckets)', () => {
  const N = 62
  const SAMPLES = 200_000
  const counts = new Array(N).fill(0)
  for (let i = 0; i < SAMPLES; i++) counts[randomInt(N)]++

  const expected = SAMPLES / N
  let chi2 = 0
  for (const c of counts) chi2 += (c - expected) ** 2 / expected

  assert.ok(chi2 < 112, `chi-square ${chi2.toFixed(1)} exceeds critical value 112 (df=61, p=0.001)`)

  // Direct check on the buckets modulo bias would inflate.
  const firstEight = counts.slice(0, 8).reduce((a, b) => a + b, 0) / 8
  const rest = counts.slice(8).reduce((a, b) => a + b, 0) / (N - 8)
  const skew = Math.abs(firstEight / rest - 1)
  assert.ok(skew < 0.03, `first-8 vs rest skew ${(skew * 100).toFixed(2)}% suggests modulo bias`)
})

test('randomString respects length and charset', () => {
  const cs = 'abc'
  const s = randomString(100, cs)
  assert.equal(s.length, 100)
  assert.ok([...s].every((c) => cs.includes(c)))
})

test('randomString rejects an empty charset', () => {
  assert.throws(() => randomString(10, ''))
})

test('randomStringRequiring includes at least one from each set', () => {
  const sets = ['abc', 'XYZ', '789', '!@#']
  for (let i = 0; i < 500; i++) {
    const s = randomStringRequiring(16, sets)
    assert.equal(s.length, 16)
    for (const set of sets) {
      assert.ok([...s].some((c) => set.includes(c)), `missing a char from ${set} in ${s}`)
    }
  }
})

test('randomStringRequiring falls back when length < set count', () => {
  const s = randomStringRequiring(2, ['abc', 'XYZ', '789', '!@#'])
  assert.equal(s.length, 2)
})

test('shuffle preserves the multiset', () => {
  const orig = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  const s = shuffle([...orig])
  assert.deepEqual([...s].sort((a, b) => a - b), orig)
})

test('entropy math is exact', () => {
  assert.equal(bits(32, 62), 32 * Math.log2(62))
  assert.equal(bits(0, 62), 0)
  assert.equal(bits(10, 1), 0)
  assert.ok(Math.abs(bits(6, 2048) - 66) < 1e-9, 'six words from 2048 is exactly 66 bits')
})

test('grade thresholds', () => {
  assert.equal(grade(40), 'bad')
  assert.equal(grade(63.9), 'bad')
  assert.equal(grade(64), 'warn')
  assert.equal(grade(127), 'warn')
  assert.equal(grade(128), 'ok')
  assert.equal(grade(512), 'ok')
})

test('crackTime does not overflow at high entropy', () => {
  for (const b of [128, 256, 512, 4096]) {
    const t = crackTime(b)
    assert.ok(!t.includes('Infinity') && !t.includes('NaN'), `bad output at ${b} bits: ${t}`)
  }
  assert.equal(crackTime(1), 'instantly')
})

test('hex encodes correctly', () => {
  assert.equal(toHex(new Uint8Array([0, 15, 16, 255])), '000f10ff')
})

test('base64 round-trips through atob', () => {
  const b = randomBytes(48)
  const decoded = Uint8Array.from(atob(toBase64(b)), (c) => c.charCodeAt(0))
  assert.deepEqual([...decoded], [...b])
})

test('base64url is URL-safe and unpadded', () => {
  for (let i = 0; i < 200; i++) {
    const s = toBase64Url(randomBytes(16))
    assert.ok(!/[+/=]/.test(s), `unsafe chars in ${s}`)
  }
})

test('base32 matches RFC 4648 test vectors', () => {
  const enc = (s) => toBase32(new TextEncoder().encode(s))
  assert.equal(enc(''), '')
  assert.equal(enc('f'), 'MY======')
  assert.equal(enc('fo'), 'MZXQ====')
  assert.equal(enc('foo'), 'MZXW6===')
  assert.equal(enc('foob'), 'MZXW6YQ=')
  assert.equal(enc('fooba'), 'MZXW6YTB')
  assert.equal(enc('foobar'), 'MZXW6YTBOI======')
})

test('groupChars splits evenly', () => {
  assert.equal(groupChars('abcdefghij', 5), 'abcde-fghij')
  assert.equal(groupChars('abc', 5), 'abc')
})

test('wordlist is exactly 2048 unique words', () => {
  assert.equal(WORDS.length, 2048, 'must be a power of two for exact entropy')
  assert.equal(new Set(WORDS).size, 2048, 'duplicates would skew the distribution')
  assert.ok(WORDS.every((w) => /^[a-z]{3,8}$/.test(w)), 'all words lowercase, 3-8 chars')
  assert.equal(Math.log2(WORDS.length), 11)
})

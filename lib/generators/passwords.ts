import { randomString, randomStringRequiring, randomBytes, randomInt, pick } from '@/lib/random'
import { bits } from '@/lib/entropy'
import { LOWER, UPPER, DIGITS, SYMBOLS, AMBIGUOUS, strip } from '@/lib/charsets'
import { WORDS, WORD_BITS } from '@/lib/wordlist/list'
import type { Generator } from './types'
import { num, bool, str } from './types'

export const password: Generator = {
  slug: 'password',
  name: 'Random Password',
  seoName: 'Random Password Generator',
  category: 'passwords',
  blurb: 'Uniformly random characters from a charset you control.',
  keywords: ['password', 'random', 'strong', 'secure'],
  envKey: 'PASSWORD',
  fields: [
    { kind: 'slider', key: 'length', label: 'Length', min: 8, max: 128, default: 32, ticks: [8, 16, 32, 64, 128] },
    { kind: 'toggle', key: 'lower', label: 'a–z', default: true },
    { kind: 'toggle', key: 'upper', label: 'A–Z', default: true },
    { kind: 'toggle', key: 'digits', label: '0–9', default: true },
    { kind: 'toggle', key: 'symbols', label: '!@#', default: true },
    { kind: 'toggle', key: 'noAmbiguous', label: 'Exclude look-alikes', default: false, hint: 'Removes Il1O0o5S2Z8B' },
    { kind: 'toggle', key: 'requireEach', label: 'Require one of each', default: false, hint: 'Slightly reduces entropy' },
  ],
  generate: (o) => {
    const length = num(o, 'length', 32)
    const noAmb = bool(o, 'noAmbiguous')
    const clean = (s: string) => (noAmb ? strip(s, AMBIGUOUS) : s)

    const sets: string[] = []
    if (bool(o, 'lower')) sets.push(clean(LOWER))
    if (bool(o, 'upper')) sets.push(clean(UPPER))
    if (bool(o, 'digits')) sets.push(clean(DIGITS))
    if (bool(o, 'symbols')) sets.push(clean(SYMBOLS))

    if (sets.length === 0) {
      return {
        outputs: [{ value: '' }],
        entropyBits: 0,
        warning: 'Select at least one character set.',
      }
    }

    const union = sets.join('')
    const requireEach = bool(o, 'requireEach') && sets.length > 1 && length >= sets.length
    const value = requireEach ? randomStringRequiring(length, sets) : randomString(length, union)

    return {
      outputs: [{ value }],
      entropyBits: bits(length, union.length),
      // Requiring one of each excludes strings missing a class, so the free-uniform
      // figure becomes an upper bound rather than the exact value.
      entropyApprox: requireEach,
      meta: [
        { label: 'Charset', value: `${union.length} chars` },
        { label: 'Length', value: String(length) },
      ],
    }
  },
  explainer: {
    what: 'Each character is drawn independently and uniformly from your selected alphabet using the browser CSPRNG, with rejection sampling to eliminate modulo bias.',
    why: 'Entropy is exactly length × log₂(alphabet size) because the distribution is uniform and every position is independent. Aim for 128 bits or more for anything that could be attacked offline.',
  },
}

export const passphrase: Generator = {
  slug: 'passphrase',
  name: 'Passphrase',
  seoName: 'Passphrase Generator (Diceware)',
  category: 'passwords',
  blurb: 'Diceware-style words — memorable, and strong at enough words.',
  keywords: ['passphrase', 'diceware', 'words', 'memorable', 'xkcd'],
  fields: [
    { kind: 'slider', key: 'words', label: 'Words', min: 3, max: 12, default: 6, ticks: [3, 4, 6, 8, 12] },
    {
      kind: 'select',
      key: 'sep',
      label: 'Separator',
      default: '-',
      options: [
        { value: '-', label: 'hyphen  -' },
        { value: '.', label: 'period  .' },
        { value: '_', label: 'under  _' },
        { value: ' ', label: 'space' },
        { value: '', label: 'none' },
      ],
    },
    { kind: 'toggle', key: 'capitalize', label: 'Capitalize words', default: false },
    { kind: 'toggle', key: 'appendDigit', label: 'Append a digit', default: false, hint: 'Adds ~3.3 bits' },
  ],
  generate: (o) => {
    const count = num(o, 'words', 6)
    const sep = str(o, 'sep', '-')
    const cap = bool(o, 'capitalize')

    const chosen: string[] = []
    for (let i = 0; i < count; i++) {
      const w = pick(WORDS)
      chosen.push(cap ? w[0].toUpperCase() + w.slice(1) : w)
    }

    let value = chosen.join(sep)
    let entropy = count * WORD_BITS

    if (bool(o, 'appendDigit')) {
      value += String(randomInt(10))
      entropy += Math.log2(10)
    }

    return {
      outputs: [{ value }],
      entropyBits: entropy,
      meta: [
        { label: 'Wordlist', value: `${WORDS.length} words` },
        { label: 'Per word', value: `${WORD_BITS} bits` },
      ],
      warning: count < 5 ? 'Fewer than 5 words is weak against offline attack. Use 6 or more.' : undefined,
    }
  },
  explainer: {
    what: 'Words are drawn uniformly from a curated 2048-word list. 2048 = 2¹¹, so each word contributes exactly 11 bits.',
    why: 'Capitalization and separators add almost nothing against an attacker who knows the scheme — word count is the only lever that matters. Six words is 66 bits; eight is 88.',
  },
}

export const pin: Generator = {
  slug: 'pin',
  name: 'Numeric PIN',
  seoName: 'Random PIN Generator',
  category: 'passwords',
  blurb: 'Digits only, for devices and keypads.',
  keywords: ['pin', 'numeric', 'code', 'digits'],
  fields: [{ kind: 'slider', key: 'length', label: 'Digits', min: 4, max: 12, default: 6, ticks: [4, 6, 8, 12] }],
  generate: (o) => {
    const length = num(o, 'length', 6)
    return {
      outputs: [{ value: randomString(length, DIGITS) }],
      entropyBits: bits(length, 10),
      warning: 'PINs are only safe behind hardware rate-limiting or lockout. Never use one where offline guessing is possible.',
    }
  },
  explainer: {
    what: 'Uniform digits from the browser CSPRNG — no birthdays, no repeats bias, no 1234.',
    why: 'A 6-digit PIN is 20 bits: trivial offline, but adequate when a device locks after a few failures. The security comes from the lockout, not the PIN.',
  },
}

const CONSONANTS = 'bcdfghjklmnprstvwz'
const VOWELS = 'aeiou'

export const pronounceable: Generator = {
  slug: 'pronounceable-password',
  name: 'Pronounceable Password',
  seoName: 'Pronounceable Password Generator',
  category: 'passwords',
  blurb: 'Syllable-based — easy to say aloud, weaker per character.',
  keywords: ['pronounceable', 'speakable', 'phonetic', 'readable'],
  fields: [
    { kind: 'slider', key: 'syllables', label: 'Syllables', min: 3, max: 10, default: 6, ticks: [3, 6, 10] },
    { kind: 'toggle', key: 'digits', label: 'Append 2 digits', default: true },
  ],
  generate: (o) => {
    const syllables = num(o, 'syllables', 6)
    let value = ''
    for (let i = 0; i < syllables; i++) {
      value += randomString(1, CONSONANTS) + randomString(1, VOWELS)
    }
    // Each CV syllable: log2(18) + log2(5)
    let entropy = syllables * (Math.log2(CONSONANTS.length) + Math.log2(VOWELS.length))
    if (bool(o, 'digits')) {
      value += randomString(2, DIGITS)
      entropy += bits(2, 10)
    }
    return {
      outputs: [{ value }],
      entropyBits: entropy,
      meta: [{ label: 'Per syllable', value: `${(Math.log2(18) + Math.log2(5)).toFixed(1)} bits` }],
      warning: 'Pronounceable output carries far less entropy per character than a random password of the same length.',
    }
  },
  explainer: {
    what: 'Alternating consonant–vowel syllables from restricted alphabets, which is what makes the result speakable.',
    why: 'The restriction costs entropy: each syllable is ~6.5 bits versus ~13 bits for two random alphanumeric characters. Use only where a human must read it aloud.',
  },
}

export const passwordGenerators = [password, passphrase, pin, pronounceable]

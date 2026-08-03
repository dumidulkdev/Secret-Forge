/**
 * Builds lib/wordlist/list.ts from candidates.ts.
 *
 * Slices to an exact power of two (2^11 = 2048) so passphrase entropy is
 * exactly 11 bits/word — no rounding, no "approximately". Words are sorted
 * for reproducibility and the count is asserted at build time.
 */
import { writeFileSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')

const src = readFileSync(join(root, 'lib/wordlist/candidates.ts'), 'utf8')
const body = src.slice(src.indexOf('`') + 1, src.lastIndexOf('`'))

const TARGET = 2048

const words = [...new Set(body.split(/\s+/).filter(Boolean))]
  .filter((w) => /^[a-z]{3,8}$/.test(w))
  .sort()

if (words.length < TARGET) {
  console.error(`FAIL: need ${TARGET} words, candidates.ts yields only ${words.length}.`)
  console.error(`Add ${TARGET - words.length} more and re-run.`)
  process.exit(1)
}

// Deterministic trim: keep a spread across the alphabet rather than
// truncating the tail, which would drop every word after ~"s".
const step = words.length / TARGET
const chosen = []
for (let i = 0; i < TARGET; i++) chosen.push(words[Math.floor(i * step)])

const unique = new Set(chosen)
if (unique.size !== TARGET) {
  console.error(`FAIL: trim produced ${unique.size} unique words, expected ${TARGET}`)
  process.exit(1)
}

const out = `/**
 * GENERATED FILE — do not edit. Run \`node scripts/build-wordlist.mjs\`.
 *
 * Exactly ${TARGET} words = 2^11, so each word contributes exactly 11 bits.
 * Source pool: ${words.length} candidates in lib/wordlist/candidates.ts.
 */
export const WORDS: readonly string[] = ${JSON.stringify(chosen.sort(), null, 0).replace(/","/g, '", "')}

export const WORD_BITS = Math.log2(WORDS.length) // exactly 11
`

writeFileSync(join(root, 'lib/wordlist/list.ts'), out)
console.log(`OK: wrote ${TARGET} words (pool was ${words.length}) -> lib/wordlist/list.ts`)
console.log(`    ${Math.log2(TARGET)} bits per word`)

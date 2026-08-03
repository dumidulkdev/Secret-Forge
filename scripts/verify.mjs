/**
 * Drives the built static export in a real browser:
 *  - visits every generator route
 *  - asserts a non-empty secret actually rendered
 *  - records every network request (must be same-origin only)
 *  - captures console errors
 *  - screenshots a few key pages
 */
import { chromium } from 'playwright-core'
import { readdirSync, mkdirSync } from 'node:fs'

const BASE = 'http://127.0.0.1:4321'
const SHOTS = 'screenshots'
mkdirSync(SHOTS, { recursive: true })

const slugs = readdirSync('out', { withFileTypes: true })
  .filter((d) => d.isDirectory() && !['_next', '404'].includes(d.name))
  .map((d) => d.name)
  .filter((n) => !['bundle', 'security'].includes(n))

const browser = await chromium.launch({ channel: 'msedge' })
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  permissions: ['clipboard-read', 'clipboard-write'],
})

const offOrigin = []
const consoleErrors = []

ctx.on('request', (r) => {
  const u = r.url()
  if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) offOrigin.push(u)
})

const page = await ctx.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text())
})
page.on('pageerror', (e) => consoleErrors.push(`PAGEERROR: ${e.message}`))

const results = []

for (const slug of slugs) {
  await page.goto(`${BASE}/${slug}/`, { waitUntil: 'networkidle' })
  // Asymmetric keygen needs real time.
  const isSlow = /keypair/.test(slug)
  await page.waitForTimeout(isSlow ? 4000 : 500)

  const value = await page
    .locator('.payload')
    .first()
    .innerText()
    .catch(() => '')
  const clean = value.trim()

  // Entropy meter or strength note must be present.
  const hasMeter = (await page.locator('[role="meter"]').count()) > 0
  const h1 = await page.locator('h1').first().innerText()

  results.push({
    slug,
    ok: clean.length > 0,
    len: clean.length,
    meter: hasMeter,
    h1,
    sample: clean.slice(0, 44).replace(/\n/g, '⏎'),
  })
}

// Interaction check on the password page: regenerate must produce a new value,
// and copy must actually write to the clipboard.
await page.goto(`${BASE}/password/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
const before = (await page.locator('.payload').first().innerText()).trim()
await page.getByRole('button', { name: /regenerate/i }).click()
await page.waitForTimeout(600)
const after = (await page.locator('.payload').first().innerText()).trim()

await page
  .locator('button')
  .filter({ hasText: /^Copy$/ })
  .first()
  .click()
await page.waitForTimeout(400)
const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '<denied>')
const toastVisible = (await page.locator('text=Copied').count()) > 0

await page.screenshot({ path: `${SHOTS}/password.png` })
await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
await page.screenshot({ path: `${SHOTS}/index.png`, fullPage: false })
await page.goto(`${BASE}/jwt-secret/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(500)
await page.screenshot({ path: `${SHOTS}/jwt.png` })
await page.goto(`${BASE}/totp-secret/`, { waitUntil: 'networkidle' })
await page.waitForTimeout(900)
await page.screenshot({ path: `${SHOTS}/totp.png` })
await page.goto(`${BASE}/bundle/`, { waitUntil: 'networkidle' })
await page.getByRole('button', { name: /^Generate/i }).click()
await page.waitForTimeout(1200)
const envText = await page.locator('pre').first().innerText().catch(() => '')
await page.screenshot({ path: `${SHOTS}/bundle.png` })

// Command palette
await page.goto(`${BASE}/password/`, { waitUntil: 'networkidle' })
await page.keyboard.press('Control+k')
await page.waitForTimeout(300)
const paletteOpen = (await page.locator('[role="dialog"]').count()) > 0
await page.screenshot({ path: `${SHOTS}/palette.png` })

await browser.close()

/* ── Report ──────────────────────────────────────────────────────────── */

const bad = results.filter((r) => !r.ok)
console.log(`\nGENERATORS: ${results.length - bad.length}/${results.length} rendered a value\n`)
for (const r of results) {
  console.log(`  ${r.ok ? '✓' : '✗'} ${r.slug.padEnd(26)} ${String(r.len).padStart(5)}ch  ${r.meter ? 'meter' : '  -  '}  ${r.sample}`)
}

console.log(`\nINTERACTION`)
console.log(`  regenerate changes value : ${before !== after ? '✓' : '✗'}`)
console.log(`  clipboard write          : ${clip && clip === after ? '✓ matches displayed' : `✗ (${String(clip).slice(0, 24)})`}`)
console.log(`  copied toast             : ${toastVisible ? '✓' : '✗'}`)
console.log(`  bundle .env produced     : ${envText.includes('=') ? '✓' : '✗'} (${envText.split('\n').filter((l) => l.includes('=')).length} keys)`)
console.log(`  command palette opens    : ${paletteOpen ? '✓' : '✗'}`)

console.log(`\nNETWORK`)
console.log(`  off-origin requests      : ${offOrigin.length === 0 ? '✓ none' : '✗ ' + [...new Set(offOrigin)].join(', ')}`)

console.log(`\nCONSOLE`)
const realErrors = consoleErrors.filter((e) => !/favicon|404/i.test(e))
console.log(`  errors                   : ${realErrors.length === 0 ? '✓ none' : '✗ ' + realErrors.length}`)
for (const e of realErrors.slice(0, 8)) console.log(`      ${e.slice(0, 150)}`)

process.exit(bad.length === 0 && offOrigin.length === 0 && realErrors.length === 0 ? 0 : 1)

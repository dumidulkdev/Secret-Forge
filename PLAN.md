# Secret Forge — Implementation Plan

A client-side generator for passwords, JWT secrets, keypairs, and 30+ other
secret types. Nothing is ever sent anywhere. Dark instrument-console UI.

---

## 1. Product thesis

Three things separate this from the hundred existing "password generator" sites:

1. **Breadth with specificity.** Not one generator with knobs — 30+ generators
   that each know their own domain. The Django one emits a 50-char key from
   Django's own charset. The Laravel one emits `base64:` + 32 bytes. The JWT
   one refuses to give you fewer bits than your chosen algorithm needs.
2. **Verifiable privacy.** Static export, zero network calls, CSP that forbids
   them. The claim is checkable by the user (DevTools → Network → empty; or
   pull the ethernet cable and it still works).
3. **`.env` bundle mode.** Pick the secrets a project needs, generate them all
   at once, copy as a ready-made `.env`. No other site in this category does
   this and it's the actual job people are trying to do.

---

## 2. Stack

| Concern | Choice | Note |
|---|---|---|
| Framework | Next.js (App Router), `output: 'export'` | Static files. Real routes per generator for SEO. |
| Styling | Tailwind CSS v4 | CSS-first `@theme` config, no `tailwind.config.js`. |
| Toasts | `react-hot-toast` | With a fully custom renderer (§5.6). |
| Display font | Poppins via `next/font/google` | Self-hosted at build; no runtime Google request. |
| Mono font | JetBrains Mono via `next/font/google` | Required — see §5.2. |
| Randomness | `crypto.getRandomValues` | Never `Math.random`. |
| Asymmetric keys | `crypto.subtle.generateKey` | No library needed for RSA/EC/Ed25519. |

**Dependencies:** `next` `react` `react-dom` `tailwindcss` `@tailwindcss/postcss`
`react-hot-toast` `nanoid` `@paralleldrive/cuid2` `qrcode`
Phase 3 only: `hash-wasm` (bcrypt/argon2/PBKDF2).

ULID is ~30 lines — implement inline rather than take a dep.

---

## 3. Architecture: the generator registry

The single most important decision. Thirty hand-built pages is unmaintainable.
Instead, every generator is a **descriptor**, and one generic page renders any
descriptor. Adding a generator = adding one file.

```ts
// lib/generators/types.ts
export type Field =
  | { kind: 'slider';  key: string; label: string; min: number; max: number; step?: number; default: number }
  | { kind: 'toggle';  key: string; label: string; default: boolean; hint?: string }
  | { kind: 'select';  key: string; label: string; options: {value: string; label: string}[]; default: string }
  | { kind: 'text';    key: string; label: string; default: string; placeholder?: string }
  | { kind: 'stepper'; key: string; label: string; min: number; max: number; default: number }

export type Output = {
  value: string
  label?: string                       // multi-output: "Public key", "Private key"
  mono?: boolean                       // default true
  wrap?: boolean                       // PEM blocks wrap, passwords don't
  encodings?: Record<string, string>   // { hex, base64, base64url } — tab switcher
}

export type Result = {
  outputs: Output[]
  entropyBits?: number                 // omitted where meaningless (hashes)
  meta?: { label: string; value: string }[]   // "Algorithm: HS256", "Bytes: 32"
  warning?: string                     // e.g. "Below the 256-bit minimum for HS256"
}

export type Generator = {
  slug: string                         // → /jwt-secret
  name: string
  category: Category
  blurb: string                        // one line, shown on the index card
  fields: Field[]
  generate: (opts: Record<string, any>) => Result | Promise<Result>
  explainer: { what: string; why: string; docsUrl?: string }  // rendered below the panel
  envKey?: string                      // e.g. 'JWT_SECRET' — enables bundle mode
  lazy?: boolean                       // dynamic-import the impl (wordlists, WASM)
}
```

Routing: `app/[slug]/page.tsx` with `generateStaticParams()` over the registry.
Every generator gets `/jwt-secret`, `/django-secret-key`, `/uuid-v4` — top-level,
indexable, one keyword each. `generateMetadata()` pulls title/description from
the descriptor.

**Async is in the type from day one.** RSA-4096 keygen takes seconds; retrofitting
async later would touch every call site.

---

## 4. Generator catalogue (34)

Grouped as they appear in the sidebar.

**Passwords**
1. Random password — length 8–128, toggles a–z / A–Z / 0–9 / symbols, custom
   symbol set, exclude-ambiguous (`Il1O0`), require-one-of-each
2. Passphrase — EFF large wordlist (7776), 3–12 words, separator, capitalize,
   append digit
3. PIN — 4–12 digits
4. Pronounceable — CV-syllable construction, states its lower entropy explicitly

**JWT & API**
5. JWT secret — HS256/384/512; length auto-clamps to the algorithm minimum
6. JWT keypair RS256 — RSA-2048/4096, PEM SPKI + PKCS8
7. JWT keypair ES256 — EC P-256, PEM
8. API key — configurable prefix (`sk_live_`), body length, alphabet
9. Webhook signing secret — hex or base64
10. Bearer token — URL-safe base64url

**Framework secrets** (each emits the exact format its framework expects)
11. Django `SECRET_KEY` — 50 chars, Django's own charset
12. Rails `secret_key_base` — 128 hex chars
13. Laravel `APP_KEY` — `base64:` + 32 random bytes
14. Auth.js / NextAuth `AUTH_SECRET` — 32 bytes base64
15. Flask `SECRET_KEY` — 32 bytes hex
16. Symfony `APP_SECRET` — 32 hex chars
17. Phoenix `secret_key_base` — 64 bytes base64

**Identifiers**
18. UUID v4 — batch 1–100
19. UUID v7 — time-ordered, batch
20. NanoID — custom alphabet + size, live collision estimate
21. ULID — batch
22. CUID2 — configurable length

**Cryptographic material**
23. Random bytes — 8–512 bytes, output tabs: hex / base64 / base64url / C array
24. AES key + IV — 128/192/256, key and IV as separate outputs
25. HMAC key — sized to SHA-256/384/512 block size
26. Ed25519 keypair — PEM + OpenSSH `ssh-ed25519` format
27. X25519 keypair — PEM
28. ECDSA keypair — P-256/384/521
29. RSA keypair — 2048/3072/4096 (warns that 4096 is slow in-browser)
30. Salt — 16/32/64 bytes

**Auth & access**
31. TOTP secret — base32, `otpauth://` URI, QR code render
32. Recovery codes — batch of 8/10/16, grouped format `xxxx-xxxx-xxxx`
33. Basic auth pair — user + password + ready-to-paste `htpasswd` line
34. Wi-Fi passphrase — 63-char WPA2 max, avoids characters that break QR/router UIs

**Phase 3 (WASM, deferred):** bcrypt / Argon2id / PBKDF2 / SHA-256 of a
user-supplied input. These are *hashers*, not generators — different mental
model, own section, own warnings.

### Entropy is computed, not guessed

For uniform generation: `H = L × log₂(N)`. For passphrases: `W × log₂(7776)`.
Do **not** run zxcvbn over generated output — it's a strength *estimator* for
human-chosen passwords and will underreport a uniformly random string. The
formula is exact here because we control the distribution.

Crack-time display must state its assumption inline, e.g.
`≈ 3×10¹⁸ years @ 10¹² guesses/sec (offline, GPU)`. An unqualified "centuries"
is noise.

---

## 5. Design system — "Instrument console"

The brief: dark, tidy, highly standard, UI-element-rich, **not** AI slop. The
resolution is to design it as a *measurement device* rather than a landing page.
Hairline-boxed modules, real gauges, monospace payloads, one accent colour.
Density and precision instead of decoration.

```
┌─ PASSWORD ─────────────────────── 256 bit ─┐
│                                            │
│  k7$Rm2!vQx9#Lp4@Wz8&Nt5^Hb3               │
│                                            │
│  ENTROPY ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░  164 bits    │
│  ────────────────────────────────────────  │
│  LEN   [────●──────]  32                   │
│  a-z ▣    A-Z ▣    0-9 ▣    !@# ▣          │
│                                            │
│  [ REGENERATE ]  r      [ COPY ]  c        │
└────────────────────────────────────────────┘
```

### 5.1 Colour

Defined once as Tailwind v4 `@theme` tokens in `app/globals.css`.

| Token | Value | Use |
|---|---|---|
| `--color-base` | `#0A0B0D` | Page. Not pure black — pure black kills the hairlines. |
| `--color-panel` | `#0E1013` | Module fill |
| `--color-raised` | `#14171B` | Inputs, active tabs |
| `--color-line` | `#1E2227` | Hairlines (1px, everywhere) |
| `--color-line-hot` | `#2C3239` | Hover / focus hairline |
| `--color-text` | `#E6E8EA` | Payloads, headings |
| `--color-dim` | `#8A9199` | Labels, meta |
| `--color-faint` | `#4A5158` | Units, disabled, tick marks |
| `--color-accent` | `#FFB000` | Amber. Actions, active states, focus. |
| `--color-ok` | `#4ADE80` | Entropy ≥ 128 bits |
| `--color-warn` | `#FBBF24` | 64–127 bits |
| `--color-bad` | `#F87171` | < 64 bits |

One accent. Amber reads as instrumentation (phosphor, warning lamps) and is
nobody's default AI-generated purple. Semantic colours appear *only* on the
entropy meter and warnings — never decoratively.

### 5.2 Type — and why Poppins can't do this alone

Poppins is a geometric sans: `0`/`O`, `1`/`l`/`I`, and `5`/`S` are near-identical
at small sizes. A user misreading one character in a copied secret is a real
failure. So:

- **Poppins** — all UI chrome. Headings, labels, buttons, body. Weights 400 /
  500 / 600 only. Labels are `11px / 600 / uppercase / tracking-[0.14em]` — this
  micro-label treatment is what makes it read as an instrument.
- **JetBrains Mono** — every generated value, without exception. Slashed zero,
  disambiguated `Il1`, tabular figures.

Scale (tight, deliberate — 6 sizes, no more): `11 / 13 / 15 / 20 / 28 / 40`.

Payloads render at `15px` with `letter-spacing: 0.02em` and are chunked visually
into 4-char groups via a subtle `::after` background stripe on alternating
groups — improves manual transcription without inserting real characters.

### 5.3 Structure

- **1px hairlines, radius 0–2px.** No shadows. Depth comes from the
  `base → panel → raised` value ladder, not from blur.
- **Corner ticks.** Each module draws 6px L-brackets at its four corners in
  `--color-faint`. Costs nothing, instantly reads as technical drawing. This is
  the signature detail.
- **Inline header rules.** The panel title sits *in* the top border with the
  rule breaking around it (`┌─ PASSWORD ───`), plus a right-aligned status value.
- **8px baseline grid.** All spacing is a multiple of 8. Non-negotiable — the
  "tidy" in the brief is entirely this.
- **Two-column ≥1024px:** left rail = category nav + search; right = generator.
  Single column below, rail becomes a `⌘K` palette.

### 5.4 Custom UI elements

These are where "UI element enhancing" gets spent. Each is a small custom
component, not a library import.

| Element | Behaviour |
|---|---|
| **Entropy meter** | 20 discrete segments, not a smooth bar. Fills by bit count with the ok/warn/bad ramp. Numeric label always present — never colour-alone. |
| **Slider** | Custom track: 1px line, tick marks at 8/16/32/64/128, square 12px handle, live value in mono to the right. |
| **Toggle** | `▣ / ▢` square checkbox, 14px, amber when on. No iOS pill switches. |
| **Segmented control** | For algorithm/encoding selection. Hairline-boxed row, active cell filled `--color-raised` with an amber top-border. |
| **Copy button** | Text label + keycap glyph. On success the label swaps to `COPIED` for 900ms and the button border flashes amber. Toast fires alongside. |
| **Scramble reveal** | On regenerate, characters cycle random glyphs for 260ms then settle left-to-right. The one flourish. Killed by `prefers-reduced-motion`. |
| **Encoding tabs** | For byte-based generators: hex / base64 / base64url / C-array, switching the same underlying bytes. |
| **History strip** | Last 5 values, in-memory only, monospace, click to re-copy. Cleared on unload. |
| **Keycap hints** | Small `[r]` `[c]` `[⌘K]` glyphs on buttons. Reinforces keyboard-first. |

### 5.5 Motion

120ms, `ease-out`, opacity + 2px translate only. No spring, no bounce, no scale.
Exceptions: the 260ms scramble, and the copy-flash. All wrapped in
`@media (prefers-reduced-motion: no-preference)`.

### 5.6 Toasts (`react-hot-toast`)

Default react-hot-toast is a white rounded pill with a shadow — exactly the look
we're avoiding. Use `toast.custom()` with a themed renderer:

```
▍ COPIED   password → clipboard
```

Left 2px amber bar, `--color-panel` fill, 1px `--color-line` border, radius 2px,
no shadow, Poppins 12px uppercase label + dim mono detail. Bottom-right,
`duration: 1800`.

**Policy — toasts are for invisible outcomes only:**

- ✅ Copy succeeded / failed (clipboard API can fail on insecure contexts)
- ✅ Clipboard auto-cleared
- ✅ `.env` bundle assembled (n secrets)
- ✅ Slow keygen finished (RSA-4096)
- ❌ Regenerate — the value visibly changed, a toast is noise
- ❌ Option toggled — the meter visibly moved

`toast.promise` wraps RSA/Ed25519 generation.

### 5.7 Explicitly banned

Non-negotiable list, because "avoid AI slop" needs to be operational:

- Purple→blue (or any) gradient backgrounds, gradient text, mesh blobs
- `backdrop-blur` glassmorphism cards
- Glowing orbs, floating particles, animated grids
- `rounded-2xl` + `shadow-2xl` floating cards
- Emoji in UI copy; ✨/🚀/🔒 anywhere
- Centered hero with a big gradient headline and two pill buttons
- "Blazingly fast", "Powered by AI", "Secure by design" marketing copy
- Icon libraries used decoratively — icons only where they carry meaning

---

## 6. Security model

The product claim. Everything here is implementable and checkable.

- **CSPRNG only.** `crypto.getRandomValues`. A lint rule bans `Math.random`
  in `lib/`.
- **Rejection sampling.** `bytes[i] % charset.length` is biased whenever 256 is
  not a multiple of the charset size — a 62-char alphabet over-weights the first
  8 characters by ~1.6%. Discard bytes ≥ `256 - (256 % N)` and redraw. Implement
  once in `lib/random.ts`; every generator goes through it. Unit-test the
  distribution.
- **Zero network.** Static export, no analytics on generator routes, fonts
  self-hosted by `next/font`. Ship `connect-src 'none'` in the CSP meta tag so a
  future accidental `fetch` fails loudly instead of silently exfiltrating.
- **Never persisted.** Secrets stay in React state. `localStorage` holds only
  non-secret preferences (last-used length, toggles) under an explicit allowlist
  of keys.
- **Never in the URL.** No query params, no hash. Options are in-memory; the
  shareable thing is the *route*, never the value.
- **Clipboard auto-clear.** Optional (default on), 60s, overwrites with an empty
  string and toasts. Note honestly in the explainer that clipboard managers may
  retain history regardless.
- **`autocomplete="off"`, `spellcheck="false"`, no `<form>`** on any input near a
  secret, so password managers and browser autofill stay out.
- **An honest note page.** `/security` explaining what is and isn't guaranteed —
  including that a compromised browser or extension can read anything on the
  page, and how to verify the no-network claim (offline test / DevTools).

---

## 7. `.env` bundle mode

Route: `/bundle`. Checklist of every generator with an `envKey`, grouped by
category, plus presets (`Next.js + Auth.js`, `Django`, `Rails`, `Laravel`,
`Express + JWT`). Generate-all produces:

```
# Generated 2026-08-02 · secretforge · client-side, never transmitted
AUTH_SECRET=…
JWT_SECRET=…
DATABASE_PASSWORD=…
```

Copy-all, download-as-`.env`, and per-line regenerate. This is the feature worth
building well — it's the actual workflow.

---

## 8. File layout

```
app/
  layout.tsx              fonts, Toaster, CSP meta, shell
  page.tsx                index — category grid of all generators
  [slug]/page.tsx         generic generator page (generateStaticParams)
  bundle/page.tsx
  security/page.tsx
  globals.css             @theme tokens, base layer
components/
  panel/                  Panel, PanelHeader, CornerTicks
  controls/               Slider, Toggle, Segmented, Stepper, TextField
  output/                 SecretField, EncodingTabs, ScrambleText, CopyButton
  meter/                  EntropyMeter, CrackTime
  nav/                    Sidebar, CommandPalette, SearchInput
  toast/                  renderer + notify() wrapper
lib/
  random.ts               getRandomBytes, unbiasedPick, shuffle
  entropy.ts              bits(), crackTime()
  encoding.ts             hex, base64, base64url, base32, PEM, ssh-ed25519
  generators/
    index.ts              registry (imports all, exports Map)
    types.ts
    password.ts  passphrase.ts  jwt.ts  keypairs.ts
    frameworks.ts  identifiers.ts  crypto-material.ts  auth.ts
  wordlist/eff-large.ts   lazy chunk, ~60KB
hooks/
  useGenerator.ts         options state + debounced regenerate + history
  useCopy.ts              clipboard + auto-clear + toast
  useHotkeys.ts
```

---

## 9. Accessibility

- Amber `#FFB000` on `#0E1013` is ~10:1 — passes AAA for text. Verify every
  token pair; the `--color-faint` on `--color-panel` pairing is decorative-only.
- Entropy meter carries `role="meter"` with `aria-valuenow`/`aria-valuetext`, and
  always shows the number. Colour is never the sole signal.
- Copy success announced via a visually-hidden `aria-live="polite"` region —
  react-hot-toast alone is not reliably announced.
- Visible focus ring: 1px amber outline + 2px offset, on `--color-base`.
- Full keyboard operation, logical tab order, hotkeys disabled while a text
  input has focus.
- `prefers-reduced-motion` removes the scramble (value swaps instantly) and all
  transitions.
- Secret payload is a `readonly` styled `<div>` with `tabIndex={0}` and
  `user-select: all`, so triple-click and Ctrl+A select exactly the value.

---

## 10. Build phases

**Phase 1 — foundation**
Next.js + Tailwind v4 + fonts. Theme tokens. Panel / CornerTicks / Slider /
Toggle / Segmented / SecretField / CopyButton / EntropyMeter. Toast renderer.
`lib/random.ts` with rejection sampling + tests. Registry types.
*Exit criterion: password generator fully working, visually final.*

**Phase 2 — breadth**
Generators 1–22 (passwords through identifiers). Index page, `[slug]` routing,
per-generator metadata + explainers. Sidebar, search, `⌘K` palette. Hotkeys.
*Exit: 22 generators live, every route indexable.*

**Phase 3 — crypto & auth**
WebCrypto keypairs (23–30) with async UI + `toast.promise`. PEM and OpenSSH
encoders. TOTP + QR. Recovery codes, htpasswd, Wi-Fi.
*Exit: all 34 shipping.*

**Phase 4 — bundle & polish**
`.env` bundle mode + presets. History strip. Clipboard auto-clear.
`/security` page. Scramble animation. Full a11y pass.

**Phase 5 — hardening**
Distribution tests over the RNG (chi-square on charset selection). Entropy-math
unit tests. Lighthouse. Offline verification test. `Math.random` lint rule.
Cross-browser check on Ed25519 (`crypto.subtle` support is recent — needs a
capability check and a clear "unsupported in this browser" state, not a crash).

---

## 11. Open decisions

- **Ed25519 in `crypto.subtle`** landed only recently across browsers. Feature-
  detect and degrade to a clear message rather than shipping a polyfill — a JS
  Ed25519 implementation is a much larger trust surface than the rest of the app.
- **RSA-4096** takes 2–15s and blocks the main thread. Either accept it with a
  progress state, or move keygen to a Web Worker. Recommend: accept in Phase 3,
  worker in Phase 5 if it feels bad.
- **Wordlist weight.** 60KB gzipped is fine as a lazy chunk but must not enter
  the main bundle — enforce with a bundle-size check in CI.

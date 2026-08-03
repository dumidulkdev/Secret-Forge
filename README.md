# Secret Forge

A client-side generator for passwords, cryptographic keypairs, framework secrets, and identifiers. 

Most online password generators are either opaque about their randomness, track analytics, or generate generic strings that don't match the specific requirements of modern frameworks. Secret Forge is designed to be a verifiable, zero-dependency alternative.

## Security Model

This tool generates sensitive material. Its security claims are checkable:

1. **Zero network transmission:** The application is a static export. It has no backend. The production build includes a strict `connect-src 'none'` Content Security Policy. Any accidental `fetch` or WebSocket connection will fail at the browser level.
2. **CSPRNG only:** All randomness derives from `crypto.getRandomValues`. `Math.random` is entirely banned via linting.
3. **Unbiased distributions:** A naive `byte % charset.length` operation introduces modulo bias. Secret Forge routes all generation through a rejection-sampling loop to guarantee exact uniform distributions across all character sets.
4. **No persistence:** Secrets live in React state. They are never written to `localStorage` or appended to the URL.

*Note: While the application cannot exfiltrate data, any browser extension with page access can read the DOM. For root certificates or high-value production signing keys, use an offline air-gapped machine, not a browser.*

## Features

- **34 Generators:** Passwords, passphrases (Diceware), JWT secrets, API keys, UUIDs (v4/v7), ULIDs, NanoIDs, asymmetric keypairs (RSA, ECDSA, Ed25519, X25519), and framework-specific formats (Django, Rails, Laravel, Auth.js, etc.).
- **Exact Entropies:** Because distributions are uniform, entropy is calculated mathematically ($H = L \times \log_2 N$), rather than guessed via dictionary heuristics like `zxcvbn`.
- **`.env` Bundle Builder:** Select the secrets your stack requires, generate them simultaneously, and copy a formatted `.env` block.

## Development

Requires Node.js 22+.

```bash
npm install
npm run dev
```

The wordlist for passphrases is pre-compiled to exactly 2,048 words (11 bits per word). If you modify `lib/wordlist/candidates.ts`, rebuild the list:

```bash
npm run wordlist
```

Tests cover the entropy math, encoders, and run a chi-square goodness-of-fit test to ensure the rejection sampling has no regressions:

```bash
npm run test
```

## Deployment

Secret Forge is a standard Next.js static export. There is no Node.js server to run in production.

```bash
# Optional: Set for absolute URLs in canonicals, sitemap, and JSON-LD.
# If omitted, the site degrades cleanly to relative URLs.
export NEXT_PUBLIC_SITE_URL=https://your-domain.com

npm run build
```

This command populates the `out/` directory. Serve this directory using Nginx, Caddy, or any static site host (e.g., Coolify Static Site). 

Because `trailingSlash: true` is configured, ensure your web server resolves directories to their inner `index.html` (e.g., `try_files $uri $uri/index.html =404;` in Nginx).

## License

MIT

import type { Metadata, Viewport } from 'next'
import { Poppins, JetBrains_Mono } from 'next/font/google'
import { Shell } from '@/components/Shell'
import { SITE, HAS_URL, SITE_URL, url, ogUrl } from '@/lib/site'
import { JsonLd, websiteLd, appLd } from '@/lib/seo'
import './globals.css'

// Self-hosted at build time by next/font — no runtime request to Google,
// which is load-bearing for the zero-network claim.
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-poppins',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains',
  display: 'swap',
})

export const metadata: Metadata = {
  // metadataBase gates on HAS_URL — `new URL('')` throws, and when there's
  // no domain, relative canonicals are the correct fallback.
  ...(HAS_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: {
    default: `${SITE.name} — Password, JWT Secret & API Key Generator`,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  generator: 'Next.js',
  keywords: [
    'password generator',
    'jwt secret generator',
    'api key generator',
    'secret generator',
    'random password',
    'uuid generator',
    'encryption key generator',
    'client-side',
    'offline password generator',
  ],
  authors: [{ name: SITE.name }],
  creator: SITE.name,
  publisher: SITE.name,
  alternates: { canonical: '/' },
  ...(HAS_URL
    ? {
        openGraph: {
          type: 'website' as const,
          siteName: SITE.name,
          title: `${SITE.name} — Generate secrets locally`,
          description: SITE.description,
          locale: SITE.locale,
          url: url(),
        },
        twitter: {
          card: 'summary_large_image' as const,
          title: `${SITE.name} — Generate secrets locally`,
          description: SITE.description,
        },
      }
    : {}),
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  category: 'technology',
  formatDetection: { telephone: false, email: false, address: false },
  manifest: '/manifest.webmanifest',
}

export const viewport: Viewport = {
  themeColor: SITE.themeColor,
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={SITE.lang} className={`${poppins.variable} ${jetbrains.variable}`}>
      <head>
        {/*
          connect-src 'none' is the enforcement behind the privacy claim: any
          accidental fetch/XHR/WebSocket fails loudly in the console instead of
          silently exfiltrating a generated secret.

          Production only — the dev server needs a websocket for HMR. That means
          the guarantee must be verified against a built site, not `next dev`.
        */}
        {process.env.NODE_ENV === 'production' && (
          <meta
            httpEquiv="Content-Security-Policy"
            content={[
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data:",
              "font-src 'self'",
              "connect-src 'none'",
              "form-action 'none'",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "object-src 'none'",
            ].join('; ')}
          />
        )}
        <meta name="referrer" content="no-referrer" />
        <JsonLd data={[websiteLd(), appLd()]} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  )
}

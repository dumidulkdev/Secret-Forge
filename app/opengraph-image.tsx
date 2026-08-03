import { ImageResponse } from 'next/og'
import { SITE } from '@/lib/site'

export const alt = `${SITE.name} — ${SITE.tagline}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Required by output: 'export' — the PNG is rendered once at build time.
export const dynamic = 'force-static'

/**
 * OG card in the instrument-console language: hairlines, corner ticks, a
 * segmented entropy meter, one amber accent. Rendered at build time by Satori.
 *
 * Uses system sans rather than Poppins — Satori needs a font buffer, and
 * fetching one at build would add a network dependency for marginal gain on
 * an image nobody inspects closely.
 */
export default function OgImage() {
  // Satori requires explicit display on any element with >1 child, and has no
  // CSS cascade — every style is inline and literal.
  const tick = (pos: Record<string, number>, borders: Record<string, string>) => (
    <div style={{ position: 'absolute', display: 'flex', width: 28, height: 28, ...pos, ...borders }} />
  )

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0a0b0d',
          padding: 64,
          position: 'relative',
          fontFamily: 'sans-serif',
        }}
      >
        {tick({ top: 40, left: 40 }, { borderTop: '3px solid #4a5158', borderLeft: '3px solid #4a5158' })}
        {tick({ top: 40, right: 40 }, { borderTop: '3px solid #4a5158', borderRight: '3px solid #4a5158' })}
        {tick({ bottom: 40, left: 40 }, { borderBottom: '3px solid #4a5158', borderLeft: '3px solid #4a5158' })}
        {tick({ bottom: 40, right: 40 }, { borderBottom: '3px solid #4a5158', borderRight: '3px solid #4a5158' })}

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ display: 'flex', fontSize: 22, letterSpacing: 6, color: '#8a9199', fontWeight: 600 }}>
            SECRET FORGE
          </div>
          <div style={{ display: 'flex', flex: 1, height: 1, background: '#1e2227' }} />
          <div style={{ display: 'flex', fontSize: 22, color: '#4a5158', letterSpacing: 2 }}>34 GENERATORS</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', fontSize: 68, color: '#e6e8ea', fontWeight: 600, lineHeight: 1.1 }}>
            Generate secrets in your browser.
          </div>
          <div style={{ display: 'flex', fontSize: 30, color: '#8a9199', lineHeight: 1.4 }}>
            Passwords, JWT secrets, API keys, keypairs. Nothing is ever transmitted.
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: 20 }, (_, i) => (
              <div key={i} style={{ display: 'flex', width: 48, height: 16, background: i < 16 ? '#ffb000' : '#1e2227' }} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: '#4a5158' }}>
            <div style={{ display: 'flex', letterSpacing: 3 }}>ENTROPY 256 BITS</div>
            <div style={{ display: 'flex', color: '#ffb000', letterSpacing: 3 }}>0 NETWORK CALLS</div>
          </div>
        </div>
      </div>
    ),
    size,
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import type { Output } from '@/lib/generators/types'
import { ScrambleText } from './ScrambleText'
import { Rule } from '@/components/panel/Panel'

/* ── Copy button ─────────────────────────────────────────────────────── */

export function CopyButton({
  onCopy,
  copied,
  label = 'Copy',
  keycap,
  primary = false,
  disabled = false,
}: {
  onCopy: () => void
  copied: boolean
  label?: string
  keycap?: string
  primary?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onCopy}
      disabled={disabled}
      className={`group relative flex items-center justify-center gap-2 border px-4 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        copied ? 'anim-flash border-accent text-accent' : 'border-line text-dim hover:border-line-hot hover:bg-raised hover:text-text'
      } ${primary ? 'bg-raised' : ''}`}
    >
      <span className="lbl" style={copied ? { color: 'var(--color-accent)' } : undefined}>
        {copied ? 'Copied' : label}
      </span>
      {keycap && <Keycap>{keycap}</Keycap>}
    </button>
  )
}

export function ActionButton({
  onClick,
  children,
  keycap,
  busy = false,
  accent = false,
}: {
  onClick: () => void
  children: React.ReactNode
  keycap?: string
  busy?: boolean
  accent?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`flex items-center justify-center gap-2 border px-4 py-2 transition-colors disabled:cursor-wait ${
        accent
          ? 'border-accent bg-accent/10 text-accent hover:bg-accent/20'
          : 'border-line text-dim hover:border-line-hot hover:bg-raised hover:text-text'
      }`}
    >
      <span className="lbl" style={accent ? { color: 'var(--color-accent)' } : undefined}>
        {busy ? 'Working…' : children}
      </span>
      {keycap && !busy && <Keycap>{keycap}</Keycap>}
    </button>
  )
}

export function Keycap({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="num hidden border border-line-hot px-1 text-[10px] leading-[1.4] text-faint transition-colors group-hover:border-faint sm:inline"
    >
      {children}
    </span>
  )
}

/* ── Encoding tabs ───────────────────────────────────────────────────── */

function EncodingTabs({
  encodings,
  active,
  onChange,
}: {
  encodings: Record<string, string>
  active: string
  onChange: (k: string) => void
}) {
  const keys = Object.keys(encodings)
  return (
    <div className="flex flex-wrap" role="tablist">
      {keys.map((k) => {
        const isActive = k === active
        return (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(k)}
            className={`relative border-r border-line px-3 py-1.5 text-2xs uppercase tracking-[0.14em] transition-colors ${
              isActive ? 'bg-raised text-accent' : 'text-faint hover:bg-raised/50 hover:text-dim'
            }`}
          >
            {isActive && <span className="absolute inset-x-0 top-0 h-px bg-accent" />}
            {k}
          </button>
        )
      })}
    </div>
  )
}

/* ── QR ──────────────────────────────────────────────────────────────── */

function QrBlock({ data }: { data: string }) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    QRCode.toDataURL(data, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 320,
      color: { dark: '#e6e8ea', light: '#0e1013' },
    })
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setSrc(null))
    return () => {
      alive = false
    }
  }, [data])

  if (!src) return null
  return (
    <div className="flex justify-center border-t border-line bg-base/40 p-5">
      <div className="relative border border-line p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="QR code for the otpauth URI" width={160} height={160} className="block" />
      </div>
    </div>
  )
}

/* ── Secret field ────────────────────────────────────────────────────── */

export function SecretField({
  output,
  copied,
  onCopy,
  index = 0,
  animate = true,
}: {
  output: Output
  copied: boolean
  onCopy: (value: string, label: string) => void
  index?: number
  animate?: boolean
}) {
  const [enc, setEnc] = useState<string>(() => Object.keys(output.encodings ?? {})[0] ?? '')
  const encodings = output.encodings
  const value = encodings && enc && encodings[enc] !== undefined ? encodings[enc] : output.value
  const isEmpty = !value

  return (
    <div className="border border-line bg-base/40">
      {(output.label || encodings) && (
        <>
          <div className="flex items-center justify-between gap-3">
            {output.label && <span className="lbl px-3 py-2">{output.label}</span>}
            {encodings && <EncodingTabs encodings={encodings} active={enc} onChange={setEnc} />}
          </div>
          <Rule />
        </>
      )}

      <div className="p-4">
        {isEmpty ? (
          <p className="text-xs text-faint">—</p>
        ) : (
          <div
            tabIndex={0}
            className={`payload text-sm leading-relaxed text-text ${output.wrap ? 'payload-wrap max-h-56 overflow-y-auto' : ''}`}
          >
            {output.wrap || !animate ? value : <ScrambleText text={value} />}
          </div>
        )}
      </div>

      {output.qr && <QrBlock data={output.qr} />}

      <Rule />
      <div className="flex items-stretch">
        <button
          type="button"
          onClick={() => onCopy(value, output.label ?? 'value')}
          disabled={isEmpty}
          className={`group flex flex-1 items-center justify-center gap-2 py-2.5 transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
            copied ? 'bg-accent/10' : 'hover:bg-raised'
          }`}
        >
          <span className="lbl" style={copied ? { color: 'var(--color-accent)' } : undefined}>
            {copied ? 'Copied' : 'Copy'}
          </span>
          {index === 0 && <Keycap>c</Keycap>}
        </button>
      </div>
    </div>
  )
}

'use client'

import toast from 'react-hot-toast'

/**
 * react-hot-toast's default is a white rounded pill with a shadow — precisely
 * the look this design system rejects. Everything goes through toast.custom
 * with the renderer below.
 *
 * Policy: toasts are for INVISIBLE outcomes only. Copying (no visual change),
 * clipboard clearing (happens later), bundle assembly. Never for regenerate or
 * option toggles — the value visibly changed, so a toast is pure noise.
 */

type Kind = 'ok' | 'bad' | 'info'

const BAR: Record<Kind, string> = {
  ok: 'var(--color-accent)',
  bad: 'var(--color-bad)',
  info: 'var(--color-faint)',
}

function Toast({ id, kind, label, detail }: { id: string; kind: Kind; label: string; detail?: string }) {
  return (
    <div
      className="anim-in pointer-events-auto flex max-w-sm items-stretch border border-line bg-panel"
      role="status"
      onClick={() => toast.dismiss(id)}
    >
      {/* 2px accent bar, flush left. No shadow, no radius. */}
      <span className="w-0.5 shrink-0" style={{ background: BAR[kind] }} aria-hidden />
      <div className="flex items-baseline gap-2.5 px-3 py-2.5">
        <span className="lbl shrink-0" style={{ color: BAR[kind] }}>
          {label}
        </span>
        {detail && <span className="num truncate text-2xs text-dim">{detail}</span>}
      </div>
    </div>
  )
}

function emit(kind: Kind, label: string, detail?: string, duration = 1800) {
  return toast.custom((t) => <Toast id={t.id} kind={kind} label={label} detail={detail} />, { duration })
}

export const notify = {
  copied: (what: string) => emit('ok', 'Copied', `${what} → clipboard`),
  copyFailed: (reason?: string) => emit('bad', 'Copy failed', reason ?? 'clipboard unavailable', 3500),
  cleared: () => emit('info', 'Clipboard cleared', 'auto-clear elapsed', 2400),
  bundled: (n: number) => emit('ok', 'Bundle ready', `${n} secret${n === 1 ? '' : 's'} generated`),
  downloaded: (name: string) => emit('ok', 'Downloaded', name),
  generated: (what: string) => emit('ok', 'Generated', what, 1400),
  error: (msg: string) => emit('bad', 'Error', msg, 4000),
}

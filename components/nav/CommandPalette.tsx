'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { search, GENERATOR_COUNT as TOTAL } from '@/lib/generators'
import { CornerTicks } from '@/components/panel/Panel'

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const results = useMemo(() => search(q).slice(0, 40), [q])

  useEffect(() => {
    if (open) {
      setQ('')
      setSel(0)
      // rAF so the element exists before we focus it.
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  useEffect(() => setSel(0), [q])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSel((s) => Math.min(results.length - 1, s + 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSel((s) => Math.max(0, s - 1))
      } else if (e.key === 'Enter' && results[sel]) {
        e.preventDefault()
        router.push(`/${results[sel].slug}/`)
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, results, sel, router, onClose])

  useEffect(() => {
    listRef.current?.children[sel]?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[8vh] sm:px-4 sm:pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search generators"
    >
      {/* Flat scrim — no blur. */}
      <button type="button" aria-label="Close" className="absolute inset-0 bg-base/85" onClick={onClose} />

      <div className="anim-in relative w-full max-w-xl border border-line-hot bg-panel">
        <CornerTicks color="var(--color-accent)" />

        <div className="flex items-center gap-3 border-b border-line px-4">
          <span className="lbl-faint">Find</span>
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="password, jwt, uuid…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="num flex-1 bg-transparent py-3.5 text-sm text-text placeholder:text-faint focus:outline-none"
            aria-controls="palette-results"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="num shrink-0 border border-line-hot px-1 text-[10px] leading-[1.4] text-faint transition-colors hover:text-accent"
          >
            esc
          </button>
        </div>

        {results.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-faint">No generator matches “{q}”.</p>
        ) : (
          <ul ref={listRef} id="palette-results" className="max-h-[60vh] overflow-y-auto sm:max-h-[52vh]" role="listbox">
            {results.map((g, i) => (
              <li key={g.slug} role="option" aria-selected={i === sel}>
                <button
                  type="button"
                  onMouseEnter={() => setSel(i)}
                  onClick={() => {
                    router.push(`/${g.slug}/`)
                    onClose()
                  }}
                  className={`relative flex w-full flex-col items-start gap-0.5 px-4 py-2.5 text-left transition-colors sm:flex-row sm:items-baseline sm:gap-3 ${
                    i === sel ? 'bg-raised' : 'hover:bg-raised/50'
                  }`}
                >
                  {i === sel && <span className="absolute top-0 bottom-0 left-0 w-0.5 bg-accent" />}
                  <span className={`shrink-0 text-xs ${i === sel ? 'text-text' : 'text-dim'}`}>{g.name}</span>
                  <span className="line-clamp-1 text-2xs text-faint">{g.blurb}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Keyboard hints are noise on touch. */}
        <div className="hidden items-center gap-4 border-t border-line px-4 py-2 sm:flex">
          <Hint keys="↑↓" text="navigate" />
          <Hint keys="↵" text="open" />
          <span className="num ml-auto text-[10px] text-faint">
            {results.length} of {TOTAL}
          </span>
        </div>
      </div>
    </div>
  )
}

function Hint({ keys, text }: { keys: string; text: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="num border border-line px-1 text-[10px] leading-[1.4] text-faint">{keys}</span>
      <span className="text-[10px] text-faint">{text}</span>
    </span>
  )
}

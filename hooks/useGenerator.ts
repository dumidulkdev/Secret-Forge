'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Generator, Opts, Result } from '@/lib/generators/types'
import { defaults } from '@/lib/generators/types'
import { notify } from '@/components/toast/notify'

const PREF_PREFIX = 'sf.opts.'

/** Options are non-secret and safe to persist; results never are. */
function loadOpts(g: Generator): Opts {
  const base = defaults(g.fields)
  if (typeof window === 'undefined') return base
  try {
    const raw = window.localStorage.getItem(PREF_PREFIX + g.slug)
    if (!raw) return base
    const saved = JSON.parse(raw) as Opts
    // Only accept keys the generator still declares — schema may have changed.
    const merged: Opts = { ...base }
    for (const f of g.fields) {
      if (f.key in saved && typeof saved[f.key] === typeof base[f.key]) merged[f.key] = saved[f.key]
    }
    return merged
  } catch {
    return base
  }
}

export function useGenerator(g: Generator) {
  const [opts, setOpts] = useState<Opts>(() => defaults(g.fields))
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const runId = useRef(0)
  const hydrated = useRef(false)

  const run = useCallback(
    async (o: Opts) => {
      const id = ++runId.current
      if (g.slow) setBusy(true)
      try {
        const r = await g.generate(o)
        // A slower earlier run must not overwrite a newer result.
        if (id !== runId.current) return
        setResult(r)
        const first = r.outputs[0]?.value
        if (first && !r.outputs[0]?.wrap) {
          setHistory((h) => [first, ...h.filter((x) => x !== first)].slice(0, 5))
        }
      } catch (e) {
        if (id !== runId.current) return
        notify.error(e instanceof Error ? e.message : 'Generation failed')
        setResult({ outputs: [{ value: '' }], warning: 'Generation failed in this browser.' })
      } finally {
        if (id === runId.current) setBusy(false)
      }
    },
    [g],
  )

  // Hydrate saved options client-side only, so SSR markup stays deterministic.
  useEffect(() => {
    hydrated.current = false
    const loaded = loadOpts(g)
    setOpts(loaded)
    setHistory([])
    setResult(null)
    void run(loaded)
    hydrated.current = true
  }, [g, run])

  const setOpt = useCallback(
    (key: string, value: string | number | boolean) => {
      setOpts((prev) => {
        const next = { ...prev, [key]: value }
        try {
          window.localStorage.setItem(PREF_PREFIX + g.slug, JSON.stringify(next))
        } catch {
          /* Storage disabled — preferences just don't persist. */
        }
        void run(next)
        return next
      })
    },
    [g.slug, run],
  )

  const regenerate = useCallback(() => {
    void run(opts)
  }, [opts, run])

  const reset = useCallback(() => {
    const base = defaults(g.fields)
    setOpts(base)
    try {
      window.localStorage.removeItem(PREF_PREFIX + g.slug)
    } catch {
      /* ignore */
    }
    void run(base)
  }, [g, run])

  // History is in-memory only. Belt-and-braces: drop it on unload too.
  useEffect(() => {
    const clear = () => setHistory([])
    window.addEventListener('pagehide', clear)
    return () => window.removeEventListener('pagehide', clear)
  }, [])

  return { opts, setOpt, result, busy, regenerate, reset, history }
}

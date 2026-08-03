'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '@/components/toast/notify'

const CLEAR_AFTER_MS = 60_000
const PREF_KEY = 'sf.autoclear'

export function getAutoClear(): boolean {
  if (typeof window === 'undefined') return true
  return window.localStorage.getItem(PREF_KEY) !== '0'
}

export function setAutoClear(on: boolean) {
  window.localStorage.setItem(PREF_KEY, on ? '1' : '0')
}

/**
 * Write text to the clipboard.
 *
 * Tries navigator.clipboard first (requires HTTPS/localhost). Falls back to
 * the execCommand approach (works on HTTP too) so the site functions on
 * Coolify temp domains, internal IPs, and file:// origins.
 */
async function clipboardWrite(text: string): Promise<boolean> {
  // Secure context — prefer the clean API.
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to execCommand.
    }
  }

  // HTTP fallback. execCommand returned true doesn't mean it succeeded (some
  // browsers always return true), but false definitely means failure.
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.left = '-9999px'
  ta.style.top = '-9999px'
  ta.setAttribute('readonly', '')
  document.body.appendChild(ta)
  ta.select()
  ta.setSelectionRange(0, text.length)

  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }

  document.body.removeChild(ta)
  return ok
}

/**
 * Clipboard write + optional auto-clear.
 *
 * The announce string feeds a visually-hidden aria-live region because
 * react-hot-toast is not reliably announced by screen readers.
 */
export function useCopy() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current)
      if (clearTimer.current) clearTimeout(clearTimer.current)
    },
    [],
  )

  const copy = useCallback(async (text: string, what = 'value', key = 'default') => {
    if (!text) return false

    const ok = await clipboardWrite(text)

    if (!ok) {
      notify.copyFailed('clipboard unavailable')
      setAnnounce('Copy failed')
      return false
    }

    setCopiedKey(key)
    setAnnounce(`${what} copied to clipboard`)
    notify.copied(what)

    if (flashTimer.current) clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setCopiedKey(null), 900)

    // Auto-clear only works via the secure Clipboard API, which has readText.
    // Skip it when we fell back to execCommand.
    if (getAutoClear() && navigator.clipboard?.readText) {
      if (clearTimer.current) clearTimeout(clearTimer.current)
      clearTimer.current = setTimeout(async () => {
        try {
          const current = await navigator.clipboard.readText().catch(() => null)
          if (current !== null && current !== text) return
          await navigator.clipboard.writeText('')
          notify.cleared()
        } catch {
          /* Read permission denied — leave the clipboard alone. */
        }
      }, CLEAR_AFTER_MS)
    }

    return true
  }, [])

  return { copy, copiedKey, announce }
}

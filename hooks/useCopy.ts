'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { notify } from '@/components/toast/notify'

const CLEAR_AFTER_MS = 60_000
const PREF_KEY = 'sf.autoclear'

/** Preference persistence is allowlisted to non-secret keys only. */
export function getAutoClear(): boolean {
  if (typeof window === 'undefined') return true
  return window.localStorage.getItem(PREF_KEY) !== '0'
}

export function setAutoClear(on: boolean) {
  window.localStorage.setItem(PREF_KEY, on ? '1' : '0')
}

/**
 * Clipboard write + optional auto-clear.
 *
 * The `announce` string feeds a visually-hidden aria-live region because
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

    try {
      if (!navigator.clipboard?.writeText) throw new Error('unsupported')
      await navigator.clipboard.writeText(text)
    } catch {
      // Clipboard API needs a secure context; file:// and plain http fail here.
      notify.copyFailed(window.isSecureContext ? 'permission denied' : 'requires HTTPS')
      setAnnounce('Copy failed')
      return false
    }

    setCopiedKey(key)
    setAnnounce(`${what} copied to clipboard`)
    notify.copied(what)

    if (flashTimer.current) clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setCopiedKey(null), 900)

    if (getAutoClear()) {
      if (clearTimer.current) clearTimeout(clearTimer.current)
      clearTimer.current = setTimeout(async () => {
        try {
          // Only clear if our value is still there — never stomp on something
          // the user copied from elsewhere in the meantime.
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

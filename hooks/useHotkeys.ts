'use client'

import { useEffect } from 'react'

type Handlers = Record<string, () => void>

/**
 * Single-key shortcuts, suppressed while a text input has focus so typing an
 * issuer name doesn't regenerate the secret on every "r".
 */
export function useHotkeys(handlers: Handlers, enabled = true) {
  useEffect(() => {
    if (!enabled) return

    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null
      const typing =
        el &&
        (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)

      const combo = [e.ctrlKey || e.metaKey ? 'mod+' : '', e.shiftKey && e.key.length > 1 ? 'shift+' : '', e.key.toLowerCase()].join('')

      const handler = handlers[combo]
      if (!handler) return
      // Modifier combos still fire while typing (⌘K); bare keys don't.
      if (typing && !combo.startsWith('mod+')) return

      e.preventDefault()
      handler()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handlers, enabled])
}

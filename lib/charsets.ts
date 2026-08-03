/** Character sets. Kept in one place so exclusions stay consistent. */

export const LOWER = 'abcdefghijklmnopqrstuvwxyz'
export const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const DIGITS = '0123456789'
export const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.<>?'

/** Glyphs that are easy to confuse when read off a screen or handwritten. */
export const AMBIGUOUS = 'Il1O0o5S2Z8B'

/** Symbols that commonly break shell quoting, .env parsing, or router web UIs. */
export const SHELL_UNSAFE = '\'"`\\$!&;|<>(){}[]*?~#'

export const ALNUM = LOWER + UPPER + DIGITS
export const HEX_LOWER = '0123456789abcdef'
export const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
export const CROCKFORD32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** Django's own SECRET_KEY alphabet (django.core.management.utils). */
export const DJANGO_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*(-_=+)'

export function strip(charset: string, remove: string): string {
  const bad = new Set([...remove])
  return [...charset].filter((c) => !bad.has(c)).join('')
}

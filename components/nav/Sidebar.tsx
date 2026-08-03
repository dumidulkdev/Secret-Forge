'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { CATEGORIES, byCategory } from '@/lib/generators'

export function Sidebar({
  onOpenPalette,
  onNavigate,
  /** Mobile drawer shows the header's page links, which are hidden there. */
  showPageLinks = false,
}: {
  onOpenPalette: () => void
  onNavigate?: () => void
  showPageLinks?: boolean
}) {
  const pathname = usePathname()
  const [q, setQ] = useState('')
  const needle = q.trim().toLowerCase()

  const isActive = (href: string) => pathname === href || pathname === `${href}/`

  return (
    <nav className="flex h-full flex-col" aria-label="Generators">
      <div className="p-3">
        <button
          type="button"
          onClick={onOpenPalette}
          className="group flex w-full items-center justify-between gap-2 border border-line bg-raised px-3 py-2 text-left transition-colors hover:border-line-hot"
        >
          <span className="text-2xs text-faint transition-colors group-hover:text-dim">Search generators…</span>
          {/* Keycap is meaningless on touch. */}
          <span className="num hidden border border-line-hot px-1 text-[10px] leading-[1.4] text-faint lg:inline">⌘K</span>
        </button>
      </div>

      <div className="px-3 pb-3">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter…"
          aria-label="Filter generators"
          autoComplete="off"
          spellCheck={false}
          className="w-full border border-line bg-transparent px-3 py-1.5 text-2xs text-text transition-colors placeholder:text-faint hover:border-line-hot focus:border-accent focus:outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto pb-8">
        {CATEGORIES.map((cat) => {
          const items = byCategory(cat.key).filter(
            (g) => !needle || g.name.toLowerCase().includes(needle) || (g.keywords ?? []).some((k) => k.includes(needle)),
          )
          if (items.length === 0) return null
          return (
            <div key={cat.key} className="mb-1">
              <div className="flex items-center gap-2 px-3 py-2">
                <span className="lbl-faint">{cat.label}</span>
                <span className="h-px flex-1 bg-line" />
                <span className="num text-[10px] text-faint">{items.length}</span>
              </div>
              <ul>
                {items.map((g) => {
                  const active = isActive(`/${g.slug}`)
                  return (
                    <li key={g.slug}>
                      <Link
                        href={`/${g.slug}/`}
                        onClick={onNavigate}
                        className={`relative block py-2 pr-3 pl-6 text-xs transition-colors lg:py-1.5 ${
                          active ? 'bg-raised text-text' : 'text-dim hover:bg-raised/50 hover:text-text'
                        }`}
                      >
                        {active && <span className="absolute top-0 bottom-0 left-0 w-0.5 bg-accent" />}
                        {g.name}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}

        {showPageLinks && !needle && (
          <div className="mt-2 border-t border-line pt-2">
            <div className="flex items-center gap-2 px-3 py-2">
              <span className="lbl-faint">Pages</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            {[
              { href: '/bundle/', label: '.env bundle' },
              { href: '/security/', label: 'Security model' },
            ].map((p) => (
              <Link
                key={p.href}
                href={p.href}
                onClick={onNavigate}
                className={`relative block py-2 pr-3 pl-6 text-xs transition-colors ${
                  isActive(p.href) ? 'bg-raised text-text' : 'text-dim hover:bg-raised/50 hover:text-text'
                }`}
              >
                {isActive(p.href) && <span className="absolute top-0 bottom-0 left-0 w-0.5 bg-accent" />}
                {p.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  )
}

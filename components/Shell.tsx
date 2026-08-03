'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Toaster } from 'react-hot-toast'
import { Sidebar } from '@/components/nav/Sidebar'
import { CommandPalette } from '@/components/nav/CommandPalette'
import { useHotkeys } from '@/hooks/useHotkeys'
import { GENERATOR_COUNT } from '@/lib/generators'

export function Shell({ children }: { children: React.ReactNode }) {
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const pathname = usePathname()

  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])
  const closeNav = useCallback(() => setNavOpen(false), [])

  useHotkeys({ 'mod+k': () => setPaletteOpen((v) => !v), '/': openPalette })

  // Route change closes the drawer. Covers back/forward too, which an
  // onClick-only handler would miss.
  useEffect(() => setNavOpen(false), [pathname])

  // Lock body scroll behind the drawer, and close it on Escape.
  useEffect(() => {
    if (!navOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [navOpen])

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only-live focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-60 focus:border focus:border-accent focus:bg-panel focus:px-3 focus:py-2 focus:text-xs"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line bg-base">
        <div className="flex h-12 items-center gap-1 px-2 sm:gap-3 sm:px-4">
          {/* Mobile: icon-only toggle. A text label costs width the wordmark needs. */}
          <button
            type="button"
            onClick={() => setNavOpen((v) => !v)}
            aria-expanded={navOpen}
            aria-controls="site-nav"
            aria-label={navOpen ? 'Close navigation' : 'Open navigation'}
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-transparent text-dim transition-colors hover:border-line hover:bg-raised hover:text-text lg:hidden"
          >
            <MenuIcon open={navOpen} />
          </button>

          <Link href="/" className="group flex min-w-0 shrink items-baseline gap-2.5">
            {/* whitespace-nowrap is what stops "SECRET / FORGE" wrapping. */}
            <span className="truncate text-xs font-semibold tracking-[0.08em] whitespace-nowrap text-text uppercase">
              Secret Forge
            </span>
            <span className="lbl-faint hidden whitespace-nowrap transition-colors group-hover:text-dim md:inline">
              {GENERATOR_COUNT} generators
            </span>
          </Link>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            {/* Page links live in the drawer below lg. */}
            <span className="hidden lg:flex lg:items-center lg:gap-1">
              <NavLink href="/bundle/">.env bundle</NavLink>
              <NavLink href="/security/">Security</NavLink>
            </span>

            <button
              type="button"
              onClick={openPalette}
              aria-label="Search generators"
              className="group flex h-9 items-center gap-2 border border-line px-2.5 transition-colors hover:border-line-hot hover:bg-raised"
            >
              <SearchIcon />
              <span className="lbl-faint hidden transition-colors group-hover:text-dim lg:inline">Search</span>
              <span className="num hidden border border-line-hot px-1 text-[10px] leading-[1.4] text-faint lg:inline">
                ⌘K
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px]">
        {/* Scrim — mobile only, and it is the only thing that closes on tap.
            Previously this wrapped the whole sidebar, so tapping the filter
            input dismissed the drawer mid-keystroke. */}
        {navOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeNav}
            className="fixed inset-0 top-12 z-30 bg-base/80 lg:hidden"
          />
        )}

        <aside
          id="site-nav"
          className={`fixed top-12 bottom-0 left-0 z-30 w-[min(19rem,85vw)] overflow-y-auto border-r border-line bg-base transition-transform duration-150 ease-out lg:sticky lg:top-12 lg:z-auto lg:h-[calc(100dvh-3rem)] lg:w-64 lg:shrink-0 lg:translate-x-0 ${
            navOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar onOpenPalette={openPalette} onNavigate={closeNav} showPageLinks />
        </aside>

        <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">{children}</div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={closePalette} />

      <Toaster
        position="bottom-right"
        gutter={8}
        containerClassName="!bottom-4 !right-4 !left-4 sm:!left-auto"
        toastOptions={{ duration: 1800 }}
      />
    </div>
  )
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="lbl px-2.5 py-1.5 whitespace-nowrap transition-colors hover:text-accent">
      {children}
    </Link>
  )
}

/* Icons are 1px-stroke line drawings to match the hairline system. */

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      {open ? (
        <>
          <path d="M3.5 3.5l9 9" />
          <path d="M12.5 3.5l-9 9" />
        </>
      ) : (
        <>
          <path d="M2 4h12" />
          <path d="M2 8h12" />
          <path d="M2 12h12" />
        </>
      )}
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      className="shrink-0 text-dim"
      aria-hidden
    >
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  )
}

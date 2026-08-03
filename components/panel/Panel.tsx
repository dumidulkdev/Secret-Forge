import type { ReactNode } from 'react'

/**
 * 6px L-brackets at each corner. Costs nothing, and it's the single detail
 * that makes a plain bordered box read as a technical drawing.
 */
export function CornerTicks({ color = 'var(--color-faint)' }: { color?: string }) {
  const base = 'pointer-events-none absolute h-[6px] w-[6px]'
  return (
    <>
      <span className={`${base} -top-px -left-px border-t border-l`} style={{ borderColor: color }} />
      <span className={`${base} -top-px -right-px border-t border-r`} style={{ borderColor: color }} />
      <span className={`${base} -bottom-px -left-px border-b border-l`} style={{ borderColor: color }} />
      <span className={`${base} -right-px -bottom-px border-r border-b`} style={{ borderColor: color }} />
    </>
  )
}

type PanelProps = {
  /** Sits inside the top border with the rule breaking around it. */
  title?: string
  /** Right-aligned status value in the top border. */
  status?: ReactNode
  children: ReactNode
  className?: string
  ticks?: boolean
  as?: 'div' | 'section' | 'article'
}

export function Panel({ title, status, children, className = '', ticks = true, as: Tag = 'div' }: PanelProps) {
  return (
    <Tag className={`relative border border-line bg-panel ${className}`}>
      {ticks && <CornerTicks />}

      {(title || status) && (
        // Header row overlaps the top border by -1px so the rule appears to
        // pass through the label rather than sit under it.
        <div className="relative -mt-px flex items-center gap-3 px-3">
          <span className="h-px w-3 bg-line" />
          {title && <span className="lbl shrink-0 py-2">{title}</span>}
          <span className="h-px min-w-3 flex-1 bg-line" />
          {status && <span className="shrink-0 py-2">{status}</span>}
          <span className="h-px w-3 bg-line" />
        </div>
      )}

      {children}
    </Tag>
  )
}

/** Full-bleed 1px divider inside a panel. */
export function Rule({ className = '' }: { className?: string }) {
  return <div className={`h-px bg-line ${className}`} />
}

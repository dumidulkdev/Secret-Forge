'use client'

import { grade, GRADE_LABEL, GRADE_COLOR, formatBits, crackTime, ATTACK_RATES, type AttackModel } from '@/lib/entropy'

const SEGMENTS = 20
/** Full meter at 256 bits — beyond that the bar saturates but the number keeps rising. */
const FULL_BITS = 256

export function EntropyMeter({
  bits,
  approx = false,
  model = 'gpu',
  note,
}: {
  bits: number
  approx?: boolean
  model?: AttackModel
  note?: string
}) {
  const g = grade(bits)
  const color = GRADE_COLOR[g]
  const filled = Math.min(SEGMENTS, Math.round((bits / FULL_BITS) * SEGMENTS))

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="lbl">Entropy</span>
        <span className="flex items-baseline gap-2">
          <span className="num text-sm tabular-nums" style={{ color }}>
            {approx && <span className="text-faint">≤ </span>}
            {formatBits(bits)}
          </span>
          <span className="lbl-faint" style={{ color }}>
            {GRADE_LABEL[g]}
          </span>
        </span>
      </div>

      {/* Discrete segments, not a smooth bar — reads as an instrument. */}
      <div
        className="flex gap-[3px]"
        role="meter"
        aria-valuenow={Math.round(bits)}
        aria-valuemin={0}
        aria-valuemax={FULL_BITS}
        aria-valuetext={`${Math.round(bits)} bits, ${GRADE_LABEL[g].toLowerCase()}`}
        aria-label="Entropy"
      >
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span
            key={i}
            className="h-2.5 flex-1 transition-colors duration-150"
            style={{ background: i < filled ? color : 'var(--color-line)' }}
          />
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-2xs text-faint">{ATTACK_RATES[model].label}</span>
        <span className="num text-2xs text-dim">{crackTime(bits, model)}</span>
      </div>

      {(approx || note) && (
        <p className="mt-1.5 text-2xs leading-relaxed text-faint">
          {note}
          {approx && ' Upper bound — requiring one of each class excludes some outputs.'}
        </p>
      )}
    </div>
  )
}

/** Shown where bits are meaningless (asymmetric keys, derived values). */
export function EntropyNote({ text }: { text: string }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="lbl">Strength</span>
        <span className="num text-xs text-dim">{text}</span>
      </div>
      <div className="flex gap-[3px]">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span key={i} className="h-2.5 flex-1" style={{ background: 'var(--color-line)' }} />
        ))}
      </div>
    </div>
  )
}

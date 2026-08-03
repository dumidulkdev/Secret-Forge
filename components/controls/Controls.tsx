'use client'

import { useId } from 'react'
import type { Field } from '@/lib/generators/types'

/* ── Slider ──────────────────────────────────────────────────────────── */

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  ticks,
  unit,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  ticks?: number[]
  unit?: string
  onChange: (n: number) => void
}) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100

  return (
    <div>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="lbl">
          {label}
        </label>
        <span className="num text-sm text-text tabular-nums">
          {value}
          {unit && <span className="ml-1 text-2xs text-faint">{unit}</span>}
        </span>
      </div>

      <div className="relative flex h-4 items-center">
        {/* Track: 1px line, filled portion in amber. */}
        <div className="absolute inset-x-0 h-px bg-line" />
        <div className="absolute left-0 h-px bg-accent" style={{ width: `${pct}%` }} />

        {ticks?.map((t) => {
          const tp = ((t - min) / (max - min)) * 100
          if (tp < 0 || tp > 100) return null
          return (
            <button
              key={t}
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={() => onChange(t)}
              className="absolute h-2 w-px cursor-pointer bg-line-hot transition-colors hover:bg-accent"
              style={{ left: `${tp}%` }}
            />
          )
        })}

        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(+e.target.value)}
          className="sf-range absolute inset-x-0 h-4 w-full cursor-pointer appearance-none bg-transparent"
          aria-valuetext={`${value}${unit ? ' ' + unit : ''}`}
        />
      </div>

      {ticks && (
        <div className="mt-1.5 flex justify-between">
          {ticks.map((t) => (
            <span key={t} className="num text-2xs text-faint">
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

/* ── Toggle ──────────────────────────────────────────────────────────── */

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (b: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      title={hint}
      className="group flex items-center gap-2.5 py-1 text-left transition-colors"
    >
      {/* Square checkbox, not an iOS pill. */}
      <span
        aria-hidden
        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border transition-colors ${
          checked ? 'border-accent bg-accent' : 'border-line-hot bg-transparent group-hover:border-faint'
        }`}
      >
        {checked && <span className="h-1.5 w-1.5 bg-base" />}
      </span>
      <span className={`text-xs transition-colors ${checked ? 'text-text' : 'text-dim group-hover:text-text'}`}>{label}</span>
    </button>
  )
}

/* ── Segmented control ───────────────────────────────────────────────── */

export function Segmented({
  label,
  value,
  options,
  onChange,
  compact = false,
}: {
  label?: string
  value: string
  options: { value: string; label: string }[]
  onChange: (v: string) => void
  compact?: boolean
}) {
  return (
    <div>
      {label && <div className="lbl mb-2.5">{label}</div>}
      <div className="flex flex-wrap border border-line" role="tablist">
        {options.map((opt, i) => {
          const active = opt.value === value
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={`relative flex-1 whitespace-nowrap px-3 transition-colors ${compact ? 'py-1.5 text-2xs' : 'py-2 text-xs'} ${
                i > 0 ? 'border-l border-line' : ''
              } ${active ? 'bg-raised text-text' : 'text-dim hover:bg-raised/50 hover:text-text'}`}
            >
              {/* Amber top-border marks the active cell — no fill-swap needed. */}
              {active && <span className="absolute inset-x-0 -top-px h-px bg-accent" />}
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ── Stepper ─────────────────────────────────────────────────────────── */

export function Stepper({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (n: number) => void
}) {
  const clamp = (n: number) => Math.max(min, Math.min(max, n))
  return (
    <div>
      <div className="lbl mb-2.5">{label}</div>
      <div className="flex w-fit border border-line">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          aria-label="Decrease"
          className="px-3 py-1.5 text-dim transition-colors hover:bg-raised hover:text-accent disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-dim"
        >
          −
        </button>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(clamp(+e.target.value || min))}
          className="num w-14 border-x border-line bg-raised py-1.5 text-center text-xs text-text [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          aria-label={label}
        />
        <button
          type="button"
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          aria-label="Increase"
          className="px-3 py-1.5 text-dim transition-colors hover:bg-raised hover:text-accent disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-dim"
        >
          +
        </button>
        {unit && <span className="lbl-faint self-center px-2.5">{unit}</span>}
      </div>
    </div>
  )
}

/* ── Text field ──────────────────────────────────────────────────────── */

export function TextField({
  label,
  value,
  placeholder,
  maxLength,
  onChange,
}: {
  label: string
  value: string
  placeholder?: string
  maxLength?: number
  onChange: (s: string) => void
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="lbl mb-2.5 block">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        // Keep password managers and autofill away from anything near a secret.
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-1p-ignore
        data-lpignore="true"
        className="num w-full border border-line bg-raised px-3 py-2 text-xs text-text transition-colors placeholder:text-faint hover:border-line-hot focus:border-accent focus:outline-none"
      />
    </div>
  )
}

/* ── Field dispatcher ────────────────────────────────────────────────── */

export function FieldControl({
  field,
  value,
  onChange,
}: {
  field: Field
  value: string | number | boolean
  onChange: (v: string | number | boolean) => void
}) {
  switch (field.kind) {
    case 'slider':
      return (
        <Slider
          label={field.label}
          value={value as number}
          min={field.min}
          max={field.max}
          step={field.step}
          ticks={field.ticks}
          unit={field.unit}
          onChange={onChange}
        />
      )
    case 'toggle':
      return <Toggle label={field.label} hint={field.hint} checked={value as boolean} onChange={onChange} />
    case 'select':
      return <Segmented label={field.label} value={value as string} options={field.options} onChange={onChange} />
    case 'stepper':
      return <Stepper label={field.label} value={value as number} min={field.min} max={field.max} unit={field.unit} onChange={onChange} />
    case 'text':
      return (
        <TextField
          label={field.label}
          value={value as string}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          onChange={onChange}
        />
      )
  }
}

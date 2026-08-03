'use client'

import { useMemo } from 'react'
import { getGenerator } from '@/lib/generators'
import { useGenerator } from '@/hooks/useGenerator'
import { useCopy } from '@/hooks/useCopy'
import { useHotkeys } from '@/hooks/useHotkeys'
import { Panel, Rule } from '@/components/panel/Panel'
import { FieldControl } from '@/components/controls/Controls'
import { SecretField, ActionButton } from '@/components/output/SecretField'
import { EntropyMeter, EntropyNote } from '@/components/meter/EntropyMeter'

/**
 * Takes a slug, not a Generator: descriptors carry a `generate` function, and
 * functions cannot cross the server→client boundary. The registry is imported
 * on both sides, so the client resolves the descriptor itself.
 */
export function GeneratorPanel({ slug }: { slug: string }) {
  const generator = getGenerator(slug)
  if (!generator) throw new Error(`Unknown generator: ${slug}`)
  return <Inner key={slug} generator={generator} />
}

function Inner({ generator }: { generator: NonNullable<ReturnType<typeof getGenerator>> }) {
  const { opts, setOpt, result, busy, regenerate, reset, history } = useGenerator(generator)
  const { copy, copiedKey, announce } = useCopy()

  const hotkeys = useMemo(
    () => ({
      r: regenerate,
      c: () => {
        const v = result?.outputs[0]?.value
        if (v) void copy(v, result?.outputs[0]?.label ?? generator.name, 'out-0')
      },
    }),
    [regenerate, copy, result, generator.name],
  )
  useHotkeys(hotkeys)

  const status = busy ? (
    <span className="lbl-faint" style={{ color: 'var(--color-accent)' }}>
      Generating…
    </span>
  ) : result?.meta?.[0] ? (
    <span className="num text-2xs text-faint">{result.meta[0].value}</span>
  ) : null

  return (
    <div className="space-y-5">
      <span className="sr-only-live" role="status" aria-live="polite">
        {announce}
      </span>

      <Panel title={generator.name} status={status}>
        {/* Outputs */}
        <div className="space-y-3 p-4">
          {busy && !result ? (
            <div className="border border-line bg-base/40 p-8 text-center">
              <span className="lbl-faint">Generating keypair — this can take a few seconds</span>
            </div>
          ) : (
            result?.outputs.map((out, i) => (
              <SecretField
                key={`${generator.slug}-${i}`}
                output={out}
                index={i}
                copied={copiedKey === `out-${i}`}
                animate={!generator.slow}
                onCopy={(value, label) => void copy(value, label, `out-${i}`)}
              />
            ))
          )}
        </div>

        {/* Entropy */}
        {result && (result.entropyBits !== undefined || result.entropyNote) && (
          <>
            <Rule />
            <div className="p-4">
              {result.entropyBits !== undefined ? (
                <EntropyMeter bits={result.entropyBits} approx={result.entropyApprox} note={result.entropyNote} />
              ) : (
                <EntropyNote text={result.entropyNote!} />
              )}
            </div>
          </>
        )}

        {/* Warning */}
        {result?.warning && (
          <>
            <Rule />
            <div className="flex gap-3 p-4">
              <span className="mt-0.5 h-3 w-0.5 shrink-0 bg-warn" aria-hidden />
              <p className="text-2xs leading-relaxed text-dim">{result.warning}</p>
            </div>
          </>
        )}

        {/* Controls */}
        {generator.fields.length > 0 && (
          <>
            <Rule />
            <div className="grid gap-5 p-4 sm:grid-cols-2">
              {generator.fields.map((f) => {
                const wide = f.kind === 'slider' || f.kind === 'select' || f.kind === 'text'
                return (
                  <div key={f.key} className={wide ? 'sm:col-span-2' : ''}>
                    <FieldControl field={f} value={opts[f.key]} onChange={(v) => setOpt(f.key, v)} />
                  </div>
                )
              })}
            </div>
          </>
        )}

        {/* Meta */}
        {result?.meta && result.meta.length > 0 && (
          <>
            <Rule />
            <dl className="flex flex-wrap gap-x-6 gap-y-2 p-4">
              {result.meta.map((m) => (
                <div key={m.label} className="flex items-baseline gap-2">
                  <dt className="lbl-faint">{m.label}</dt>
                  <dd className="num text-2xs text-dim">{m.value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}

        {/* Actions */}
        <Rule />
        <div className="flex flex-wrap items-center gap-2 p-4">
          <ActionButton onClick={regenerate} keycap="r" busy={busy} accent>
            Regenerate
          </ActionButton>
          {generator.fields.length > 0 && <ActionButton onClick={reset}>Reset options</ActionButton>}
        </div>
      </Panel>

      {/* History — in-memory only, cleared on unload. */}
      {history.length > 1 && (
        <Panel title="Recent" status={<span className="lbl-faint">this tab only</span>}>
          <ul className="divide-y divide-line">
            {history.slice(1).map((h, i) => (
              <li key={`${h}-${i}`}>
                <button
                  type="button"
                  onClick={() => void copy(h, 'previous value', `hist-${i}`)}
                  className="group flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left transition-colors hover:bg-raised"
                >
                  <span className="payload truncate text-2xs text-faint transition-colors group-hover:text-dim">{h}</span>
                  <span className="lbl-faint shrink-0 transition-colors group-hover:text-accent">
                    {copiedKey === `hist-${i}` ? 'Copied' : 'Copy'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {/* Explainer */}
      <Panel title="Notes">
        <div className="space-y-4 p-4">
          <div>
            <div className="lbl-faint mb-1.5">What this generates</div>
            <p className="text-xs leading-relaxed text-dim">{generator.explainer.what}</p>
          </div>
          <div>
            <div className="lbl-faint mb-1.5">What to watch for</div>
            <p className="text-xs leading-relaxed text-dim">{generator.explainer.why}</p>
          </div>
          {generator.explainer.docsUrl && (
            <a
              href={generator.explainer.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-2xs text-faint underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
            >
              Reference ↗
            </a>
          )}
        </div>
      </Panel>
    </div>
  )
}

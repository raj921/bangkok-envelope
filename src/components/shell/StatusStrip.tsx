'use client'

import type { computeEnvelope } from '@/lib/envelope'
import type { Design } from '@/lib/designs'
import { useT } from '@/i18n'

type Result = ReturnType<typeof computeEnvelope> | null

/** Square mark plus a word, never colour alone (spec §3.2). */
export const Status = ({ ok, children }: { ok: boolean; children: string }) => (
  <span className={`inline-flex items-center gap-2 px-2 py-0.5 text-caption font-semibold ${ok ? 'bg-pass-bg text-pass' : 'bg-fail-bg text-fail'}`}>
    <span className="size-2 bg-current" aria-hidden />
    {children}
  </span>
)

const Tile = ({ label, value, unit }: { label: string; value: string; unit?: string }) => (
  <div className="grid gap-1 bg-panel p-4">
    <span className="text-caption text-fg-3">{label}</span>
    <span className="font-mono text-figure-lg font-medium">
      {value}
      {unit && <span className="ml-1 text-figure text-fg-3">{unit}</span>}
    </span>
  </div>
)

/** Ruled 2×2 strip, not a row of stat cards (spec §2.5). */
export default function StatusStrip({ env, design }: { env: Result; design?: Design | null }) {
  const { t, num } = useT()
  if (!env) return <p className="text-body-sm text-fg-3">{t.emptyResult}</p>
  if (!env.ok)
    return (
      <div className="grid justify-items-start gap-2">
        <Status ok={false}>{t.notFeasible}</Status>
        <p className="text-body-sm text-fg-2">{env.error}</p>
      </div>
    )

  const shown = env[env.best ?? 'low']
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3">
        <Status ok={env.best !== null}>{env.best ? t.feasible : t.notFeasible}</Status>
        {env.best && <span className="text-body-sm text-fg-2">{t.best}: {t.branch[env.best]}</span>}
      </div>
      <div className="grid grid-cols-2 gap-px border border-line bg-line">
        <Tile label={t.land} value={num(env.landM2)} unit="m²" />
        <Tile label={t.maxGfa} value={num(shown.maxGfaM2)} unit="m²" />
        {/* With a design open, the lower row describes that design; otherwise the envelope's limit. */}
        <Tile label={design ? t.designGfa : t.floors} value={design ? num(design.gfaM2) : num(shown.slabs.length)} unit={design ? 'm²' : undefined} />
        <Tile
          label={design ? t.floorsHeight : t.height}
          value={design ? `${design.floors.length} · ${design.heightM.toFixed(0)}` : (shown.slabs.at(-1)?.top ?? 0).toFixed(1)}
          unit="m"
        />
      </div>
      {shown.reasons.length > 0 && (
        <div className="grid gap-1">
          <span className="text-caption text-fg-3">{t.why}</span>
          {/* Reasons come from src/lib in English, with clause IDs. */}
          <ul className="grid gap-1 text-body-sm text-fg-2" lang="en">
            {shown.reasons.map((r) => (
              <li key={r} className="border-l-2 border-line pl-2">
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

'use client'

import { useMemo, useState } from 'react'
import type { Polygon } from 'geojson'
import { computeEnvelope, toGeoJSON } from '@/lib/envelope'
import { computeDesigns, designToGeoJSON, type Design } from '@/lib/designs'
import type { BuildingType, Zone } from '@/lib/rules'
import { PALETTE, type MapTheme } from '@/components/map/theme'
import type { Design as View } from '@/components/shell/ResultPanel'


type Input = { plot: Polygon | null; roadEdge: number | null; roadWidth: number; zone: Zone; buildingType: BuildingType }

const passes = (d: Design) => d.floors.length > 0 && d.checks.every((c) => c.pass)

/** Envelope + designs for the current brief. Until the user picks a tab, show the best passing design ("ask once"). */
export function useAnalysis({ plot, roadEdge, roadWidth, zone, buildingType }: Input, theme: MapTheme) {
  const [picked, setPicked] = useState<View | null>(null)
  // A new plot (cleared, then drawn) goes back to the best design.
  const [had, setHad] = useState(plot !== null)
  if (had !== (plot !== null)) {
    setHad(plot !== null)
    setPicked(null)
  }

  const env = useMemo(
    () => (plot && roadEdge !== null ? computeEnvelope({ plot, roadEdge, roadWidth, zone, buildingType }) : null),
    [plot, roadEdge, roadWidth, zone, buildingType],
  )
  const designs = useMemo(
    () => (env?.ok && plot && roadEdge !== null ? computeDesigns(env, { plot, roadEdge, roadWidth, zone, buildingType }) : []),
    [env, plot, roadEdge, roadWidth, zone, buildingType],
  )

  const auto: View = [...designs].filter(passes).sort((x, y) => y.gfaM2 - x.gfaM2)[0]?.id === 'B' ? 'b' : designs.length ? 'a' : 'envelope'
  const view = picked ?? auto
  const design = designs.find((d) => d.id.toLowerCase() === view) ?? null
  const branch = env?.ok ? env[design?.branch ?? env.best ?? 'low'] : null
  const c = PALETTE[theme]

  return {
    env,
    designs,
    design,
    view,
    setView: setPicked,
    envelopeFC: branch ? toGeoJSON(branch) : undefined,
    designFC: design ? designToGeoJSON(design, { ok: design.id === 'A' ? c.a : c.b, bad: c.bad }) : undefined,
  }
}

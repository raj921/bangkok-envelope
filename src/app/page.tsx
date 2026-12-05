'use client'

import { useMemo, useState } from "react"
import BangkokMap, { type Plot } from "@/components/BangkokMap"
import InputsPanel from "@/components/InputsPanel"
import type { BuildingType, Zone } from "@/lib/rules"
import { computeEnvelope, toGeoJSON } from "@/lib/envelope"

const corners = (plot: Plot | null) => plot?.geometry.coordinates[0].length ?? 0

const Page = () => {
  const [plot, setPlot] = useState<Plot | null>(null)
  const [roadEdge, setRoadEdge] = useState<number | null>(null)
  const [roadWidth, setRoadWidth] = useState(12)
  const [zone, setZone] = useState<Zone>("ย.9")
  const [buildingType, setBuildingType] = useState<BuildingType>("condo")
  const [picking, setPicking] = useState(false)

  const env = useMemo(
    () => (plot && roadEdge !== null ? computeEnvelope({ plot: plot.geometry, roadEdge, roadWidth, zone, buildingType }) : null),
    [plot, roadEdge, roadWidth, zone, buildingType],
  )
  const shown = env?.ok ? env[env.best ?? "low"] : null

  const handlePlotChange = (next: Plot | null) => {
    if (corners(next) !== corners(plot)) setRoadEdge(null)
    setPlot(next)
  }

  return (
    <main className="relative h-dvh">
      <BangkokMap
        plot={plot}
        envelope={shown ? toGeoJSON(shown) : undefined}
        roadEdge={roadEdge}
        picking={picking}
        onPlotChange={handlePlotChange}
        onRoadEdgePick={(i) => {
          setRoadEdge(i)
          setPicking(false)
        }}
      />
      <InputsPanel
        zone={zone}
        onZone={setZone}
        buildingType={buildingType}
        onBuildingType={setBuildingType}
        roadWidth={roadWidth}
        onRoadWidth={setRoadWidth}
        roadEdge={roadEdge}
        hasPlot={plot !== null}
        picking={picking}
        onPick={() => setPicking((p) => !p)}
        onNewPlot={() => {
          setPlot(null)
          setRoadEdge(null)
          setPicking(false)
        }}
      />
      <pre className="absolute bottom-2 left-2 rounded bg-background/90 p-2 text-xs">
        {JSON.stringify(
          env?.ok
            ? { best: env.best, land: Math.round(env.landM2), maxGfa: Math.round(shown?.maxGfaM2 ?? 0), floors: shown?.slabs.length, reasons: shown?.reasons }
            : env ?? { zone, buildingType, roadWidth, roadEdge, corners: corners(plot) },
          null,
          2,
        )}
      </pre>
    </main>
  )
}

export default Page

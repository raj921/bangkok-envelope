'use client'

import { useMemo, useState } from "react"
import BangkokMap, { type Plot } from "@/components/BangkokMap"
import InputsPanel from "@/components/InputsPanel"
import CoachCard from "@/components/shell/CoachCard"
import Navbar from "@/components/shell/Navbar"
import ResultPanel from "@/components/shell/ResultPanel"
import { useTheme } from "@/components/shell/prefs"
import { useT } from "@/i18n"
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
  const [coach, setCoach] = useState(true)
  const { t, num } = useT()
  // INTEGRATOR: pass to the map as <BangkokMap theme={theme} /> once it accepts `theme: 'light' | 'dark'`, then drop this disable.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const theme = useTheme()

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
    <div className="grid h-dvh grid-rows-[auto_1fr]">
      <Navbar summary={env?.ok ? `${t.plot} ${num(env.landM2)} m² · ${zone} · ${t.types[buildingType]}` : undefined} />
      <main className="grid min-h-0 grid-cols-[320px_1fr_380px]">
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
        {/* The first click on the map (outside the card) dismisses the coach card. */}
        <section
          className="relative min-h-0"
          aria-label="3D map of plot and allowed building envelope"
          onPointerDown={(e) => (e.target as Element).closest("[data-coach]") || setCoach(false)}
        >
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
          {coach && !plot && <CoachCard />}
        </section>
        <ResultPanel env={env} />
      </main>
    </div>
  )
}

export default Page

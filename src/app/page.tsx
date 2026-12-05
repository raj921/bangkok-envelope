'use client'

import { useRef, useState } from "react"
import BangkokMap, { type MapHandle, type Plot } from "@/components/BangkokMap"
import InputsPanel from "@/components/InputsPanel"
import CoachCard from "@/components/shell/CoachCard"
import Navbar from "@/components/shell/Navbar"
import ResultPanel from "@/components/shell/ResultPanel"
import { useTheme } from "@/components/shell/prefs"
import { useT } from "@/i18n"
import type { BuildingType, Zone } from "@/lib/rules"
import Checklist from "@/components/results/Checklist"
import { useAnalysis } from "@/components/results/useAnalysis"
import { SAMPLE_PLOT } from "@/components/results/sample"

const corners = (plot: Plot | null) => plot?.geometry.coordinates[0].length ?? 0

const Page = () => {
  const [plot, setPlot] = useState<Plot | null>(null)
  const [roadEdge, setRoadEdge] = useState<number | null>(null)
  const [roadWidth, setRoadWidth] = useState(12)
  const [roadName, setRoadName] = useState<string | null>(null) // set only when the road was auto-detected
  const [zone, setZone] = useState<Zone>("ย.9")
  const [buildingType, setBuildingType] = useState<BuildingType>("condo")
  const [picking, setPicking] = useState(false)
  const [coach, setCoach] = useState(true)
  const [samples, setSamples] = useState(0) // remounts the inputs so the sample road width shows
  const { t, num } = useT()
  const theme = useTheme()
  const mapRef = useRef<MapHandle>(null)
  const a = useAnalysis({ plot: plot?.geometry ?? null, roadEdge, roadWidth, zone, buildingType }, theme)
  const env = a.env

  const handlePlotChange = (next: Plot | null) => {
    if (corners(next) !== corners(plot)) {
      setRoadEdge(null)
      setRoadName(null)
    }
    setPlot(next)
  }

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr]">
      <Navbar summary={env?.ok ? `${t.plot} ${num(env.landM2)} m² · ${zone} · ${t.types[buildingType]}` : undefined} />
      <main className="grid min-h-0 grid-cols-[320px_1fr_380px]">
        <InputsPanel
          key={samples}
          zone={zone}
          onZone={setZone}
          buildingType={buildingType}
          onBuildingType={setBuildingType}
          roadWidth={roadWidth}
          onRoadWidth={setRoadWidth}
          roadEdge={roadEdge}
          roadName={roadName}
          hasPlot={plot !== null}
          picking={picking}
          onPick={() => setPicking((p) => !p)}
          onNewPlot={() => {
            setPlot(null)
            setRoadEdge(null)
            setRoadName(null)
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
            ref={mapRef}
            theme={theme}
            padding={{ top: 32, left: 32, right: 32, bottom: 32 }}
            plot={plot}
            envelope={a.envelopeFC}
            designs={a.designFC}
            roadEdge={roadEdge}
            picking={picking}
            onPlotChange={handlePlotChange}
            onRoadEdgePick={(i) => {
              setRoadEdge(i)
              setRoadName(null)
              setPicking(false)
            }}
            onAutoRoad={(road) => {
              if (!road) return
              setRoadEdge(road.edge)
              setRoadWidth(road.width)
              setRoadName(road.name ?? '') // '' = found but unnamed; null = picked by hand
              setSamples((n) => n + 1)
            }}
          />
          {!coach && !plot && (
            <p className="pointer-events-none absolute inset-x-0 top-4 mx-auto w-fit rounded-md border border-line bg-panel px-3 py-1.5 text-body-sm shadow-sm">
              {t.drawHint}
            </p>
          )}
          {coach && !plot && (
            <CoachCard
              onSample={() => {
                setCoach(false)
                setSamples((n) => n + 1)
                mapRef.current?.loadPlot(SAMPLE_PLOT.plot)
                setRoadWidth(SAMPLE_PLOT.roadWidth)
                setRoadEdge(SAMPLE_PLOT.roadEdge)
                setRoadName(null)
              }}
            />
          )}
        </section>
        <ResultPanel env={env} shownDesign={a.design} design={a.view} onDesign={a.setView}>
          {a.design && <Checklist checks={a.design.checks} />}
        </ResultPanel>
      </main>
    </div>
  )
}

export default Page

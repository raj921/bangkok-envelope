'use client'

import { useRef, useState } from "react"
import BangkokMap, { type AutoRoad, type MapHandle, type Plot } from "@/components/BangkokMap"
import InputsPanel from "@/components/InputsPanel"
import CoachCard from "@/components/shell/CoachCard"
import Navbar from "@/components/shell/Navbar"
import ResultPanel from "@/components/shell/ResultPanel"
import { useTheme } from "@/components/shell/prefs"
import StepGuide from "@/components/guide/StepGuide"
import HelpDialog from "@/components/guide/HelpDialog"
import MapOverlays from "@/components/overlay/MapOverlays"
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
  const [roadName, setRoadName] = useState<string | null>(null) // '' = found but unnamed; null = not auto-detected
  const [zone, setZone] = useState<Zone>("ย.9")
  const [buildingType, setBuildingType] = useState<BuildingType>("condo")
  const [picking, setPicking] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [coach, setCoach] = useState(true)
  const { t, num } = useT()
  const theme = useTheme()
  const mapRef = useRef<MapHandle>(null)
  const helpRef = useRef<HTMLDialogElement>(null)
  const a = useAnalysis({ plot: plot?.geometry ?? null, roadEdge, roadWidth, zone, buildingType }, theme)
  const env = a.env
  const step = drawing ? 1 : !plot ? 0 : roadEdge === null ? 2 : 3

  const applyRoad = (road: AutoRoad | null) => {
    setRoadEdge(road?.edge ?? null)
    setRoadName(road ? (road.name ?? "") : null)
    if (road) setRoadWidth(road.width)
  }
  const handlePlotChange = (next: Plot | null) => {
    // Corners added or removed renumber the edges, so the road side has to be found again.
    if (corners(next) !== corners(plot)) setRoadEdge(next && plot ? (mapRef.current?.guessRoad(next)?.edge ?? null) : null)
    if (next) setDrawing(false)
    setPlot(next)
  }
  const startDrawing = () => {
    setCoach(false)
    setPicking(false)
    setDrawing(true)
  }
  const openHelp = () => helpRef.current?.showModal()

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr]">
      <Navbar summary={env?.ok ? `${t.plot} ${num(env.landM2)} m² · ${zone} · ${t.types[buildingType]}` : undefined} onHelp={openHelp} />
      {/* Below 1024 px the map comes first and the panels stack under it. */}
      <main className="grid min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-[320px_1fr_380px] lg:overflow-hidden">
        <InputsPanel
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
          onNewPlot={startDrawing}
        >
          <StepGuide current={step} />
        </InputsPanel>
        {/* The first click on the map (outside the card) dismisses the coach card. */}
        <section
          className="relative order-first h-[65dvh] min-h-0 lg:order-none lg:h-auto"
          aria-label="3D map of plot and allowed building envelope"
          onPointerDown={(e) => (e.target as Element).closest("[data-coach]") || setCoach(false)}
        >
          <BangkokMap
            ref={mapRef}
            theme={theme}
            padding={{ top: 96, left: 32, right: 32, bottom: 80 }}
            plot={plot}
            envelope={a.envelopeFC}
            designs={a.designFC}
            roadEdge={roadEdge}
            picking={picking}
            drawing={drawing}
            onPlotChange={handlePlotChange}
            onRoadEdgePick={(i) => {
              setRoadEdge(i)
              setRoadName(null)
              setPicking(false)
            }}
            onAutoRoad={applyRoad}
          />
          <MapOverlays map={mapRef} drawing={drawing} hasPlot={plot !== null} onDraw={startDrawing} onCancel={() => setDrawing(false)} onSearch={() => setCoach(false)} />
          {coach && !plot && !drawing && (
            <CoachCard
              onDraw={startDrawing}
              onHelp={openHelp}
              onSample={() => {
                setCoach(false)
                mapRef.current?.loadPlot(SAMPLE_PLOT.plot)
                applyRoad({ edge: SAMPLE_PLOT.roadEdge, width: SAMPLE_PLOT.roadWidth, name: null })
                setRoadName(null)
              }}
            />
          )}
        </section>
        <ResultPanel env={env} shownDesign={a.design} design={a.view} onDesign={a.setView}>
          {a.design && <Checklist checks={a.design.checks} />}
        </ResultPanel>
      </main>
      <HelpDialog ref={helpRef} />
    </div>
  )
}

export default Page

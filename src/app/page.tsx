'use client'

import { useState } from 'react'
import BangkokMap, { type Plot } from '@/components/BangkokMap'
import type { BuildingType, Zone } from '@/lib/rules'

const corners = (plot: Plot | null) => plot?.geometry.coordinates[0].length ?? 0

export default function Home() {
  const [plot, setPlot] = useState<Plot | null>(null)
  const [roadEdge, setRoadEdge] = useState<number | null>(null)
  const [roadWidth, setRoadWidth] = useState(12)
  const [zone, setZone] = useState<Zone>('ย.9')
  const [buildingType, setBuildingType] = useState<BuildingType>('condo')

  function handlePlotChange(next: Plot | null) {
    // Edge indices only mean something for the shape they were picked on.
    if (corners(next) !== corners(plot)) setRoadEdge(null)
    setPlot(next)
  }

  return (
    <main className="relative h-dvh">
      <BangkokMap onPlotChange={handlePlotChange} />
      {/* Temporary: shows the inputs until the panel and envelope exist. */}
      <pre className="absolute bottom-2 left-2 rounded bg-background/90 p-2 text-xs">
        {JSON.stringify({ zone, buildingType, roadWidth, roadEdge, corners: corners(plot) }, null, 2)}
      </pre>
    </main>
  )
}

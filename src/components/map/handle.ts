import type { Map as MapLibreMap, PaddingOptions } from 'maplibre-gl'
import type { TerraDraw } from 'terra-draw'
import { flyToPlot, type CameraPreset } from './camera'
import { currentPlot, type Plot } from './draw'
import { detectRoad, type AutoRoad } from './autoRoad'

/** What the page can ask of the map: camera views, a ready-made plot, and the drawing buttons. */
export type MapHandle = {
  preset: (name: CameraPreset) => void
  loadPlot: (plot: Plot) => void
  undo: () => void
  finish: () => void
  flyTo: (center: [number, number]) => void
  /** Frontage road for an edited plot (corners added or removed), read from what the map shows. */
  guessRoad: (plot: Plot) => AutoRoad | null
}

type Latest = { roadEdge: number | null; padding: PaddingOptions; onPlotChange?: (plot: Plot | null) => void }

export function mapHandle(map: MapLibreMap, draw: TerraDraw, latest: () => Latest): MapHandle {
  return {
    preset: (name) => {
      const p = currentPlot(draw)
      if (p) flyToPlot(map, p, latest().roadEdge, name, latest().padding)
    },
    // Put a ready-made plot (sample or pasted) into Terra Draw as if the user had drawn it.
    loadPlot: (p) => {
      draw.clear()
      const [id] = draw.addFeatures([{ ...p, properties: { mode: 'polygon' } }]).map((r) => r.id)
      draw.setMode('select')
      if (id !== undefined) draw.selectFeature(id)
      latest().onPlotChange?.(currentPlot(draw) ?? null)
      flyToPlot(map, p, null, 'overview', latest().padding)
    },
    undo: () => draw.undo(),
    // Terra Draw has no public finish call; its polygon mode closes on an Enter keyup on the canvas.
    finish: () => map.getCanvas().dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' })),
    flyTo: (center) => map.flyTo({ center, zoom: 17.6, pitch: 45, duration: 1200, essential: false }),
    guessRoad: (p) => detectRoad(map, p),
  }
}

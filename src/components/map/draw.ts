import type { Map as MapLibreMap } from 'maplibre-gl'
import type { Feature, Polygon } from 'geojson'
import {
  TerraDraw, TerraDrawModeUndoRedo, TerraDrawPolygonMode, TerraDrawSelectMode, TerraDrawUndoRedoKeyboardShortcuts,
  ValidateNotSelfIntersecting,
} from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'

export type Plot = Feature<Polygon>

// Polygon mode also stores its corner/closing markers as Point features with mode 'polygon'; only a finished Polygon is the plot.
export const currentPlot = (draw: Pick<TerraDraw, 'getSnapshot'>) =>
  draw.getSnapshot().find((f) => f.properties.mode === 'polygon' && f.geometry.type === 'Polygon' && !f.properties.currentlyDrawing) as
    | Plot
    | undefined

/** Terra Draw with one plot at a time: polygon drawing (no self-intersections), then select/edit. */
export function createDraw(map: MapLibreMap, onFinish: (plot: Plot) => void, onCorner?: (accepted: boolean) => void) {
  const d = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      new TerraDrawPolygonMode({
        validation: (f, ctx) => {
          const r = ValidateNotSelfIntersecting(f)
          if (String(ctx.updateType) === 'commit') onCorner?.(r.valid) // Terra Draw drops a crossing corner silently, so report it
          return r
        },
      }),
      new TerraDrawSelectMode({
        flags: {
          polygon: {
            feature: {
              draggable: true,
              coordinates: { draggable: true, midpoints: { draggable: true }, deletable: true }, // drag an edge's middle dot to add a corner
            },
          },
        },
      }),
    ],
    // Undo the last corner while drawing (button, or Ctrl/Cmd+Z).
    undoRedo: { modeLevel: new TerraDrawModeUndoRedo(), keyboardShortcuts: new TerraDrawUndoRedoKeyboardShortcuts() },
  })
  d.start()
  d.setMode('static') // the map pans until the user chooses to draw

  // A newly finished polygon replaces the old one, then becomes editable.
  d.on('finish', (id, { mode }) => {
    if (mode !== 'polygon') return // select-mode edits also fire finish; only a new plot moves the camera
    const old = d.getSnapshot().filter((f) => f.properties.mode === 'polygon' && f.geometry.type === 'Polygon' && f.id !== id)
    d.removeFeatures(old.map((f) => f.id!))
    d.setMode('select')
    d.selectFeature(id)
    const plot = currentPlot(d)
    if (plot) onFinish(plot)
  })
  return d
}

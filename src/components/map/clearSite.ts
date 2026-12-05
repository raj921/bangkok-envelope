import type { ExpressionSpecification, Map as MapLibreMap } from 'maplibre-gl'
import type { Plot } from './draw'
import { centroid, inRing } from '@/lib/geo'

const LAYER = 'building-3d'

/** Existing buildings on the plot would be demolished; flatten them so the proposal shows. */
export function prepareClearing(map: MapLibreMap) {
  // The style's own height/base are expressions or numbers; wrap them, don't replace them.
  const h = map.getPaintProperty(LAYER, 'fill-extrusion-height') as ExpressionSpecification | number | undefined
  const b = map.getPaintProperty(LAYER, 'fill-extrusion-base') as ExpressionSpecification | number | undefined
  const cleared: ExpressionSpecification = ['boolean', ['feature-state', 'cleared'], false]
  if (h !== undefined) map.setPaintProperty(LAYER, 'fill-extrusion-height', ['case', cleared, 0, h])
  if (b !== undefined) map.setPaintProperty(LAYER, 'fill-extrusion-base', ['case', cleared, 0, b])
}

export function clearSite(map: MapLibreMap, plot: Plot | null) {
  const source = map.getLayer(LAYER)?.source
  if (!source) return
  map.removeFeatureState({ source, sourceLayer: 'building' })
  if (!plot) return
  const ring = plot.geometry.coordinates[0]
  const px = ring.map((c) => map.project(c as [number, number]))
  const box: [[number, number], [number, number]] = [
    [Math.min(...px.map((p) => p.x)), Math.min(...px.map((p) => p.y))],
    [Math.max(...px.map((p) => p.x)), Math.max(...px.map((p) => p.y))],
  ]
  const mid = centroid(ring)
  // On the plot if it overlaps it: a corner inside the plot, its centre inside, or it contains the plot's centre.
  const onPlot = (b: number[][]) => inRing(centroid(b), ring) || inRing(mid, b) || b.some((c) => inRing(c, ring))
  for (const f of map.queryRenderedFeatures(box, { layers: [LAYER] })) {
    const outer = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : null
    if (outer && f.id !== undefined && onPlot(outer)) map.setFeatureState({ source, sourceLayer: 'building', id: f.id }, { cleared: true })
  }
}

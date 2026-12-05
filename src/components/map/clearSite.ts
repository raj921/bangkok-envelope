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

// Last cleared set per map. Runs on every idle, so it must be idempotent: changing feature state
// re-renders the map, which fires idle again, and an unconditional update never lets the map settle.
const cleared = new WeakMap<MapLibreMap, string>()

export function clearSite(map: MapLibreMap, plot: Plot | null) {
  const source = map.getLayer(LAYER)?.source
  if (!source) return
  const ids = plot ? onPlot(map, plot) : []
  const key = ids.join(',')
  if (key === (cleared.get(map) ?? '')) return
  cleared.set(map, key)
  map.removeFeatureState({ source, sourceLayer: 'building' })
  for (const id of ids) map.setFeatureState({ source, sourceLayer: 'building', id }, { cleared: true })
}

/** Ids of rendered buildings that overlap the plot: a corner inside it, its centre inside it, or it contains the plot's centre. */
function onPlot(map: MapLibreMap, plot: Plot) {
  const ring = plot.geometry.coordinates[0]
  const px = ring.map((c) => map.project(c as [number, number]))
  const box: [[number, number], [number, number]] = [
    [Math.min(...px.map((p) => p.x)), Math.min(...px.map((p) => p.y))],
    [Math.max(...px.map((p) => p.x)), Math.max(...px.map((p) => p.y))],
  ]
  const mid = centroid(ring)
  const overlaps = (b: number[][]) => inRing(centroid(b), ring) || inRing(mid, b) || b.some((c) => inRing(c, ring))
  const ids = new Set<string | number>()
  for (const f of map.queryRenderedFeatures(box, { layers: [LAYER] })) {
    const outer = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : null
    if (outer && f.id !== undefined && overlaps(outer)) ids.add(f.id)
  }
  return [...ids].sort()
}

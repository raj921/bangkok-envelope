import type { Map as MapLibreMap } from 'maplibre-gl'
import type { LineString } from 'geojson'
import { frontageRoad, type Road } from '@/lib/road'
import type { Plot } from './draw'

export type AutoRoad = NonNullable<ReturnType<typeof frontageRoad>>

/** Guess the frontage from the roads drawn around the plot (ask once, the user can still re-pick). */
export function detectRoad(map: MapLibreMap, plot: Plot): AutoRoad | null {
  const ring = plot.geometry.coordinates[0]
  const px = ring.map((c) => map.project(c as [number, number]))
  const pad = 120 // px around the plot; roads beyond 40 m are dropped in metres anyway
  const box: [[number, number], [number, number]] = [
    [Math.min(...px.map((p) => p.x)) - pad, Math.min(...px.map((p) => p.y)) - pad],
    [Math.max(...px.map((p) => p.x)) + pad, Math.max(...px.map((p) => p.y)) + pad],
  ]
  const roads: Road[] = map
    .queryRenderedFeatures(box)
    .filter((f) => f.sourceLayer === 'transportation' && (f.geometry.type === 'LineString' || f.geometry.type === 'MultiLineString'))
    .flatMap((f) => {
      const lines = f.geometry.type === 'LineString' ? [(f.geometry as LineString).coordinates] : (f.geometry as unknown as { coordinates: number[][][] }).coordinates
      const name = (f.properties['name:en'] || f.properties['name:latin'] || f.properties.name || '') as string
      return lines.map((coords) => ({ coords, cls: String(f.properties.class), name }))
    })
  return frontageRoad(ring, roads)
}

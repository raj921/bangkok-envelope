import type { FeatureCollection, Polygon } from 'geojson'
import type { Design } from './types'

const GAP_M = 0.15 // gap under each floor's top so floor lines read in 3D

// One extruded Feature per floor part; the whole design is `bad` when its class/road-access check fails.
export function designToGeoJSON(design: Design, colors: { ok: string; bad: string }): FeatureCollection<Polygon> {
  const color = design.checks.find((c) => c.id === 'class')?.pass === false ? colors.bad : colors.ok
  return {
    type: 'FeatureCollection',
    features: design.floors.flatMap((fl) =>
      fl.rings.map((coordinates) => ({
        type: 'Feature' as const,
        geometry: { type: 'Polygon' as const, coordinates },
        properties: { color, base_height: fl.base, height: fl.top - GAP_M, inside: fl.inside },
      })),
    ),
  }
}

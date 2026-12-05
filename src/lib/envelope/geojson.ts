import type { FeatureCollection, Polygon } from 'geojson'
import type { Branch } from './branches'

export const ENVELOPE_COLOR = '#7dd3fc'

// One extruded Feature per ring part per slab, in the shape the map's fill-extrusion layer reads.
export function toGeoJSON(branch: Branch, color = ENVELOPE_COLOR): FeatureCollection<Polygon> {
  return {
    type: 'FeatureCollection',
    features: branch.slabs.flatMap((s) =>
      s.rings.map((coordinates) => ({
        type: 'Feature' as const,
        geometry: { type: 'Polygon' as const, coordinates },
        properties: { color, base_height: s.base, height: s.top },
      })),
    ),
  }
}

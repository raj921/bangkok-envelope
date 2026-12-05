import type { Map as MapLibreMap } from 'maplibre-gl'
import { EdgesLayer } from './edges-layer'

const EMPTY = { type: 'FeatureCollection' as const, features: [] }

/** Our overlays on top of the basemap: design massing, see-through envelope, its edges, the road-edge line. */
export function addOverlays(m: MapLibreMap) {
  m.addSource('envelope', { type: 'geojson', data: EMPTY })
  m.addSource('design', { type: 'geojson', data: EMPTY })
  // Envelope is see-through "allowed space" (colour and opacity come from the theme); the design sits solid inside.
  m.addLayer({ id: 'design', type: 'fill-extrusion', source: 'design', paint: {
    'fill-extrusion-color': ['get', 'color'],
    'fill-extrusion-base': ['get', 'base_height'],
    'fill-extrusion-height': ['get', 'height'],
    'fill-extrusion-opacity': 1,
  } })
  // Solid massing first; the see-through envelope then composites over it with depth.
  m.addLayer({ id: 'envelope', type: 'fill-extrusion', source: 'envelope', paint: {
    'fill-extrusion-base': ['get', 'base_height'],
    'fill-extrusion-height': ['get', 'height'],
    'fill-extrusion-vertical-gradient': false,
  } })
  const e = new EdgesLayer()
  m.addLayer(e)
  m.addSource('road-edge', { type: 'geojson', data: { type: 'LineString', coordinates: [] } })
  m.addLayer({
    id: 'road-edge',
    type: 'line',
    source: 'road-edge',
    layout: { 'line-cap': 'round' },
    paint: { 'line-color': '#f97316', 'line-width': 6 },
  })
  return e
}

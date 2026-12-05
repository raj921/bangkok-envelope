import type { Map as MapLibreMap, ExpressionSpecification } from 'maplibre-gl'

export type MapTheme = 'light' | 'dark'

// Map colours. MapLibre can't read CSS variables, so the ones with a CSS twin (env, a, b, bad, road)
// are checked against globals.css by src/app/tokens.test.ts.
export const PALETTE = {
  light: {
    land: '#EEEBE3', water: '#C9D6DC', roadMajor: '#FFFFFF', roadMinor: '#F7F5EF', casing: '#D9D4C8',
    building: '#D6D2C8', label: '#6B665B', env: '#1667C9', envOpacity: 0.18, light: 0.45,
    a: '#B36B00', b: '#6A4FD1', bad: '#B8321F', road: '#EA580C',
  },
  dark: {
    land: '#141513', water: '#0F1B21', roadMajor: '#2A2B27', roadMinor: '#20211E', casing: '#0B0C0A',
    building: '#2C2D29', label: '#8C887D', env: '#6CC6FF', envOpacity: 0.14, light: 0.3,
    a: '#FFB22E', b: '#A797FF', bad: '#FF6A5A', road: '#F97316',
  },
} as const

// MapLibre can't shape Thai (ui-spec §5), so map labels stay Latin; `name` and `name_en` are left out because they fall back to Thai.
const LATIN: ExpressionSpecification = ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], '']
const HIDDEN = /^(poi_|road_one_way|highway-shield|road_shield|natural_earth|landcover_wetland|road_area_pattern)/
const MAJOR = /motorway|trunk|primary|secondary|tertiary/

/** Recolour OpenFreeMap liberty in place. Paint/layout only, so sources, our layers and Terra Draw survive. */
export function applyBasemapTheme(map: MapLibreMap, theme: MapTheme) {
  const p = PALETTE[theme]
  map.setLight({ anchor: 'map', position: [1.5, 210, 35], color: '#FFF6E8', intensity: p.light })
  for (const layer of map.getStyle().layers) {
    const { id, type } = layer
    const sourceLayer = 'source-layer' in layer ? layer['source-layer'] : undefined
    const paint = (name: Parameters<MapLibreMap['setPaintProperty']>[1], value: string | number) => map.setPaintProperty(id, name, value)
    if (type === 'background') paint('background-color', p.land)
    if (!sourceLayer) continue // our overlays and Terra Draw's layers have no source-layer
    if (HIDDEN.test(id)) {
      map.setLayoutProperty(id, 'visibility', 'none')
    } else if (type === 'symbol') {
      if (layer.layout?.['text-field']) map.setLayoutProperty(id, 'text-field', LATIN)
      paint('text-color', p.label)
      paint('text-halo-color', p.land)
      paint('text-halo-width', 1.2)
    } else if (sourceLayer === 'water' || sourceLayer === 'waterway') {
      paint(type === 'fill' ? 'fill-color' : 'line-color', p.water)
    } else if (['park', 'landuse', 'landcover', 'aeroway'].includes(sourceLayer) && type === 'fill') {
      paint('fill-color', p.land) // muted: land use blends into the ground so only the proposal has colour
    } else if (sourceLayer === 'transportation' && type === 'line') {
      paint('line-color', id.includes('casing') ? p.casing : MAJOR.test(id) ? p.roadMajor : p.roadMinor)
    } else if (sourceLayer === 'building' && type === 'fill') {
      paint('fill-color', p.building)
      paint('fill-outline-color', p.casing)
    } else if (sourceLayer === 'building' && type === 'fill-extrusion') {
      paint('fill-extrusion-color', p.building)
      // Below 1 MapLibre draws each extrusion layer in its own pass, so our massing (added later) always shows
      // through neighbours that stand between the camera and the plot. 0.7 keeps the city reading as solid.
      paint('fill-extrusion-opacity', 0.7)
    }
  }
  map.setPaintProperty('envelope', 'fill-extrusion-color', p.env)
  map.setPaintProperty('envelope', 'fill-extrusion-opacity', p.envOpacity)
}

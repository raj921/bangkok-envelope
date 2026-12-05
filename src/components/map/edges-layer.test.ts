import { expect, test } from 'vitest'
import { MercatorCoordinate } from 'maplibre-gl'
import { slabEdges } from './edges-layer'

const ring = [[100.56, 13.737], [100.561, 13.737], [100.561, 13.738], [100.56, 13.738], [100.56, 13.737]]
const slab = (base_height: number, height: number) =>
  ({ type: 'Feature' as const, geometry: { type: 'Polygon' as const, coordinates: [ring] }, properties: { base_height, height } })

test('identical stacked slabs draw only the outer rings, plus all corners', () => {
  const data = { type: 'FeatureCollection' as const, features: [slab(0, 3), slab(3, 6), slab(6, 9)] }
  const segments = slabEdges(data, MercatorCoordinate.fromLngLat(ring[0] as [number, number])).length / 6
  expect(segments).toBe(3 * 4 + 2 * 4) // 4 corners per slab, bottom ring at 0 and top ring at 9
})

test('a setback step draws both rings at the step', () => {
  const small = [[100.5602, 13.7372], [100.5608, 13.7372], [100.5608, 13.7378], [100.5602, 13.7378], [100.5602, 13.7372]]
  const tower = { ...slab(3, 6), geometry: { type: 'Polygon' as const, coordinates: [small] } }
  const data = { type: 'FeatureCollection' as const, features: [slab(0, 3), tower] }
  const segments = slabEdges(data, MercatorCoordinate.fromLngLat(ring[0] as [number, number])).length / 6
  expect(segments).toBe(2 * 4 + 4 * 4) // corners, plus podium bottom, podium top, tower bottom, tower top
})

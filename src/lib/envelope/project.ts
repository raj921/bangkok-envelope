import type { Position } from 'geojson'

export type XY = { x: number; y: number }
export type Origin = { lng: number; lat: number }

// WGS84 metres per degree at a latitude (standard series); equirectangular error is negligible at plot scale.
export function metresPerDegree(lat: number) {
  const p = (lat * Math.PI) / 180
  return {
    lat: 111132.92 - 559.82 * Math.cos(2 * p) + 1.175 * Math.cos(4 * p) - 0.0023 * Math.cos(6 * p),
    lng: 111412.84 * Math.cos(p) - 93.5 * Math.cos(3 * p) + 0.118 * Math.cos(5 * p),
  }
}

// Vertex mean of an open ring; close enough to the area centroid to anchor a local projection.
export function originOf(ring: Position[]): Origin {
  const n = ring.length
  return {
    lng: ring.reduce((s, p) => s + p[0], 0) / n,
    lat: ring.reduce((s, p) => s + p[1], 0) / n,
  }
}

export function toMetres([lng, lat]: Position, o: Origin): XY {
  const m = metresPerDegree(o.lat)
  return { x: (lng - o.lng) * m.lng, y: (lat - o.lat) * m.lat }
}

export function toLngLat({ x, y }: XY, o: Origin): [number, number] {
  const m = metresPerDegree(o.lat)
  return [o.lng + x / m.lng, o.lat + y / m.lat]
}

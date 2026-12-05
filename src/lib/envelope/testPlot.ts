import type { Polygon } from 'geojson'
import { toLngLat, toMetres, type XY } from './project'

// Test helper: build plots in local metres around a Sukhumvit-area origin.
export const ORIGIN = { lng: 100.561, lat: 13.737 }

export function plotFromMetres(pts: [number, number][]): Polygon {
  const ring = pts.map(([x, y]) => toLngLat({ x, y }, ORIGIN))
  return { type: 'Polygon', coordinates: [[...ring, ring[0]]] }
}

export const ringToMetres = (ring: number[][]): XY[] => ring.map((p) => toMetres(p, ORIGIN))

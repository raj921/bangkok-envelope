import fc from 'fast-check'
import type { Polygon } from 'geojson'
import { toLngLat, toMetres, type XY } from './project'

// Test helper: build plots in local metres around a Sukhumvit-area origin.
export const ORIGIN = { lng: 100.561, lat: 13.737 }

export function plotFromMetres(pts: [number, number][]): Polygon {
  const ring = pts.map(([x, y]) => toLngLat({ x, y }, ORIGIN))
  return { type: 'Polygon', coordinates: [[...ring, ring[0]]] }
}

export const ringToMetres = (ring: number[][]): XY[] => ring.map((p) => toMetres(p, ORIGIN))

// Random convex plots for property tests: distinct angles on a circle, sorted, one radius.
export const convexPlot = fc
  .uniqueArray(fc.integer({ min: 0, max: 359 }), { minLength: 3, maxLength: 8 })
  .chain((angles) => fc.tuple(fc.constant(angles.sort((a, b) => a - b)), fc.double({ min: 5, max: 120, noNaN: true })))
  .map(([angles, r]) => angles.map((d): [number, number] => [r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180)]))

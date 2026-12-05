import fc from 'fast-check'
import { expect, test } from 'vitest'
import type { BuildingType, Zone } from '../rules'
import { computeEnvelope } from './index'
import { plotFromMetres } from './testPlot'

// Convex polygons: distinct angles on a circle, sorted, each corner at its own radius scale.
const convex = fc
  .uniqueArray(fc.integer({ min: 0, max: 359 }), { minLength: 3, maxLength: 8 })
  .chain((angles) =>
    fc.tuple(fc.constant(angles.sort((a, b) => a - b)), fc.double({ min: 5, max: 120, noNaN: true })),
  )
  .map(([angles, r]) => angles.map((d): [number, number] => [r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180)]))

const numbers = (v: unknown): number[] =>
  typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : []

test('envelope invariants hold for random convex plots', () => {
  fc.assert(
    fc.property(
      convex,
      fc.nat(),
      fc.double({ min: 1, max: 40, noNaN: true }),
      fc.constantFrom<Zone>('ย.8', 'ย.9', 'ย.10'),
      fc.constantFrom<BuildingType>('condo', 'office'),
      (pts, edgeSeed, roadWidth, zone, buildingType) => {
        const env = computeEnvelope({ plot: plotFromMetres(pts), roadEdge: edgeSeed % pts.length, roadWidth, zone, buildingType })
        if (!env.ok) return // degenerate (e.g. near-zero area) input is rejected, not thrown
        expect(numbers(env).every((n) => !Number.isNaN(n))).toBe(true)
        for (const b of [env.low, env.high]) {
          expect(b.maxGfaM2).toBeLessThanOrEqual(b.gfaCapM2)
          b.slabs.forEach((s, i) => {
            expect(s.areaM2).toBeLessThanOrEqual(env.landM2 + 0.01)
            // Clipper rounds to the millimetre, so equal-setback slabs can differ by a few millionths of their area.
            if (i > 0) expect(s.areaM2).toBeLessThanOrEqual(b.slabs[i - 1].areaM2 * (1 + 1e-5) + 0.01)
          })
        }
      },
    ),
    { numRuns: 200 },
  )
})

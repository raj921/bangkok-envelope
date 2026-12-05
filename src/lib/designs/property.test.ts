import fc from 'fast-check'
import { expect, test } from 'vitest'
import { computeEnvelope } from '../envelope'
import { convexPlot, plotFromMetres } from '../envelope/testPlot'
import type { BuildingType, Zone } from '../rules'
import { computeDesigns } from './index'

// Invariants every design keeps, whatever the plot: never over its floor-area cap, every floor inside
// the envelope at its height, planted ground never more than the open ground, and no NaN anywhere.
test('design invariants hold for random convex plots', () => {
  fc.assert(
    fc.property(
      convexPlot,
      fc.nat(),
      fc.double({ min: 1, max: 40, noNaN: true }),
      fc.constantFrom<Zone>('ย.8', 'ย.9', 'ย.10'),
      fc.constantFrom<BuildingType>('condo', 'office'),
      (pts, edgeSeed, roadWidth, zone, buildingType) => {
        const input = { plot: plotFromMetres(pts), roadEdge: edgeSeed % pts.length, roadWidth, zone, buildingType }
        const env = computeEnvelope(input)
        if (!env.ok) return
        for (const d of computeDesigns(env, input)) {
          expect(d.gfaM2).toBeLessThanOrEqual(env[d.branch].gfaCapM2 + 0.5)
          expect(d.floors.every((f) => f.inside)).toBe(true)
          expect(d.plantableM2).toBeLessThanOrEqual(d.openSpaceM2 + 0.01)
          expect([d.gfaM2, d.heightM, d.plantableM2].every(Number.isFinite)).toBe(true)
          d.floors.forEach((f, i) => i && expect(f.index).toBeGreaterThan(d.floors[i - 1].index))
        }
      },
    ),
    { numRuns: 100 },
  )
}, 60_000)

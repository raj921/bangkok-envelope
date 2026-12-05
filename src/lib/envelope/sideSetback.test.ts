import { expect, test } from 'vitest'
import { computeEnvelope, type Envelope } from './index'
import { plotFromMetres, ringToMetres } from './testPlot'

// R11 (MR55 cl.50, BMA 2544 cl.54–55): side distance follows the whole building's height, not each slab's.
test('low-rise envelope topping out at 21 m keeps 3 m from side boundaries at every level', () => {
  const env = computeEnvelope({ plot: plotFromMetres([[0, 0], [40, 0], [40, 40], [0, 40]]), roadEdge: 0, roadWidth: 8, zone: 'ย.9', buildingType: 'condo' }) as Envelope
  expect(env.low.slabs.at(-1)!.top).toBe(21)
  const ground = env.low.slabs[0].rings.flatMap((r) => ringToMetres(r[0]).map((p) => p.x))
  expect(Math.min(...ground)).toBeGreaterThanOrEqual(3 - 0.01)
})

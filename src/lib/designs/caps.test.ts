import { expect, test } from 'vitest'
import { computeEnvelope, type Envelope, type EnvelopeInput } from '../envelope'
import { plotFromMetres } from '../envelope/testPlot'
import type { BuildingType, Zone } from '../rules'
import { computeDesigns } from './index'

const run = (pts: [number, number][], roadWidth: number, zone: Zone = 'ย.9', buildingType: BuildingType = 'condo') => {
  const input: EnvelopeInput = { plot: plotFromMetres(pts), roadEdge: 0, roadWidth, zone, buildingType }
  const env = computeEnvelope(input) as Envelope
  const [a, b] = computeDesigns(env, input)
  return { env, a, b }
}

// Invariant: a design never builds more floor area than its branch allows, even when one floor alone would.
test('office in ย.8 on an 8 m road: B stays under the 1,000 m² road-tier cap (BMA56 cl.15–17)', () => {
  const { env, b } = run([[0, 0], [45, 0], [45, 45], [0, 45]], 8, 'ย.8', 'office')
  expect(env.low.gfaCapM2).toBe(1_000)
  expect(b.gfaM2).toBeLessThanOrEqual(env.low.gfaCapM2)
  expect(b.checks.filter((c) => !c.pass).map((c) => c.id)).toEqual([])
})

test('2 ha long condo plot: B stays under 10,000 m² (MR33 cl.1)', () => {
  const { env, b } = run([[0, 0], [500, 0], [500, 40], [0, 40]], 30)
  expect(env.low.gfaCapM2).toBe(9_999)
  expect(b.gfaM2).toBeLessThan(10_000)
})

test('5 ha plot on a 12 m road: A still gets a building under the 30,000 m² cap (MR33 cl.2)', () => {
  const { env, a } = run([[0, 0], [224, 0], [224, 224], [0, 224]], 12)
  expect(env.high.gfaCapM2).toBe(30_000)
  expect(a.floors.length).toBeGreaterThan(0)
  expect(a.gfaM2).toBeLessThanOrEqual(30_000)
})

// R9 + I6: the 6 m fire road loops the podium and cannot be planted, so planted ground is counted beyond it.
test('A on 40 × 40 m: half the open space is plantable outside the fire road', () => {
  const { env, a } = run([[-20, -20], [20, -20], [20, 20], [-20, 20]], 12)
  const plant = a.checks.find((c) => c.id === 'permeable')!
  expect(a.plantableM2).toBeGreaterThanOrEqual(env.permeableRequiredM2)
  expect(a.plantableM2).toBeLessThan(a.openSpaceM2) // the loop itself is not counted
  expect(plant.pass).toBe(true)
  expect(plant.clause).toContain('MR33 cl.3')
})

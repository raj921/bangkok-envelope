import { differenceD, FillRule, areaD } from 'clipper2-ts'
import { describe, expect, test } from 'vitest'
import { computeEnvelope, toGeoJSON, type Envelope } from './index'
import { plotFromMetres, ringToMetres } from './testPlot'

const square = plotFromMetres([[-20, -20], [20, -20], [20, 20], [-20, 20]]) // edge 0 faces the road at y = -20
const condo = (roadWidth: number, plot = square, roadEdge = 0) =>
  computeEnvelope({ plot, roadEdge, roadWidth, zone: 'ย.9', buildingType: 'condo' }) as Envelope

const frontGap = (env: Envelope, top: number) => {
  const slab = env.high.slabs.find((s) => s.top === top)!
  return Math.min(...slab.rings.flatMap((r) => ringToMetres(r[0]).map((p) => p.y + 20)))
}

describe('40 × 40 m square, ย.9 condo', () => {
  test('12 m road: high-rise feasible, 6 m setback all round', () => {
    const env = condo(12)
    expect(env.ok).toBe(true)
    expect(env.high.feasible).toBe(true)
    expect(env.high.slabs[0].areaM2).toBeGreaterThan(784 * 0.99)
    expect(env.high.slabs[0].areaM2).toBeLessThan(784 * 1.01)
    expect(env.best).toBe('high')
  })

  test('height plane: 6 m front at 36 m, ≥ 10.5 m at 45 m', () => {
    const env = condo(12)
    expect(frontGap(env, 36)).toBeCloseTo(6, 1)
    expect(frontGap(env, 45)).toBeGreaterThanOrEqual(10.5 - 0.01)
  })

  test('8 m road: high-rise infeasible under MR33 cl.2, low-rise fine', () => {
    const env = condo(8)
    expect(env.high.feasible).toBe(false)
    expect(env.high.reasons.some((r) => r.includes('MR33 cl.2'))).toBe(true)
    expect(env.low.feasible).toBe(true)
    expect(env.low.slabs.at(-1)!.top).toBe(21)
    expect(env.best).toBe('low')
  })

  test('toGeoJSON emits one extruded feature per slab part', () => {
    const fc = toGeoJSON(condo(12).high)
    expect(fc.features[0].properties).toEqual({ color: '#7dd3fc', base_height: 0, height: 3 })
  })
})

test('L-shaped plot: no throw, every slab stays inside the plot', () => {
  const pts: [number, number][] = [[0, 0], [40, 0], [40, 15], [15, 15], [15, 40], [0, 40]]
  const plot = plotFromMetres(pts)
  const plotM = [ringToMetres(plot.coordinates[0].slice(0, -1))]
  for (const edge of [0, 2, 3]) {
    const env = condo(12, plot, edge)
    expect(env.ok).toBe(true)
    for (const s of [...env.low.slabs, ...env.high.slabs]) {
      const outside = differenceD(s.rings.map((r) => ringToMetres(r[0])), plotM, FillRule.NonZero, 3)
      expect(outside.reduce((a, p) => a + Math.abs(areaD(p)), 0)).toBeLessThan(0.01)
    }
  }
})

test('setback larger than the plot: empty, infeasible, no throw', () => {
  const env = condo(8, plotFromMetres([[0, 0], [3, 0], [3, 3], [0, 3]]))
  for (const b of [env.low, env.high]) {
    expect(b.slabs).toEqual([])
    expect(b.feasible).toBe(false)
    expect(b.maxGfaM2).toBe(0)
  }
  expect(env.best).toBeNull()
})

test('bad input returns an error instead of throwing', () => {
  const bad = (patch: object) => computeEnvelope({ ...{ plot: square, roadEdge: 0, roadWidth: 12, zone: 'ย.9', buildingType: 'condo' }, ...patch } as never)
  expect(bad({ roadWidth: 0 }).ok).toBe(false)
  expect(bad({ roadWidth: NaN }).ok).toBe(false)
  expect(bad({ roadEdge: 4 }).ok).toBe(false)
  expect(bad({ plot: plotFromMetres([[0, 0], [1, 1], [0, 0]]) }).ok).toBe(false)
  expect(bad({ plot: { type: 'Polygon', coordinates: [[[0, 0], [NaN, 1], [1, 0], [0, 0]]] } }).ok).toBe(false)
})

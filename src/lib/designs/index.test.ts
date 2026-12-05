import { describe, expect, test } from 'vitest'
import { computeEnvelope, type Envelope, type EnvelopeInput } from '../envelope'
import { plotFromMetres } from '../envelope/testPlot'
import { computeDesigns, designToGeoJSON, type Design } from './index'

const square = [[-20, -20], [20, -20], [20, 20], [-20, 20]] as [number, number][] // edge 0 faces the road
const run = (pts: [number, number][], roadWidth: number, roadEdge = 0) => {
  const input: EnvelopeInput = { plot: plotFromMetres(pts), roadEdge, roadWidth, zone: 'ย.9', buildingType: 'condo' }
  const [a, b] = computeDesigns(computeEnvelope(input) as Envelope, input)
  return { a, b }
}
const check = (d: Design, id: string) => d.checks.find((c) => c.id === id)!

describe('40 × 40 m square, ย.9 condo', () => {
  test('12 m road: A is a stepped tower that fits the envelope', () => {
    const { a } = run(square, 12)
    const plate = a.floors[2].areaM2
    expect(plate / a.floors[0].areaM2).toBeCloseTo(0.4, 1)
    expect(a.floors.every((f) => f.inside)).toBe(true)
    expect(a.gfaM2).toBeLessThanOrEqual(7 * 1600)
    // Plane at 2 × (12 m road + 16.3 m to the rear-placed plate) ≈ 56.6 m; floors above it step back.
    const stepped = a.floors.filter((f) => f.index >= 2 && f.areaM2 < plate - 1)
    expect(stepped.length).toBeGreaterThan(0)
    expect(stepped[0].base).toBeGreaterThanOrEqual(36)
    expect(stepped.every((f) => f.areaM2 >= 250)).toBe(true)
    expect(a.heightM).toBeGreaterThan(54)
    expect(a.checks.filter((c) => !c.pass).map((c) => c.id)).toEqual([])
    expect(check(a, 'far').actual).toMatch(/uses \d+% of allowed/)
  })

  test('8 m road: A fails MR33 cl.2, B passes every check', () => {
    const { a, b } = run(square, 8)
    expect(check(a, 'class').pass).toBe(false)
    expect(check(a, 'class').clause).toBe('MR33 cl.2')
    expect(check(a, 'class').why.en).toContain('10 m')
    expect(designToGeoJSON(a, { ok: 'green', bad: 'red' }).features.every((x) => x.properties!.color === 'red')).toBe(true)
    expect(b.heightM).toBe(21)
    expect(b.floors).toHaveLength(7)
    expect(b.checks.filter((c) => !c.pass)).toEqual([])
  })

  test('designToGeoJSON colours floors and leaves a gap between them', () => {
    const { a } = run(square, 12)
    const fc = designToGeoJSON(a, { ok: 'green', bad: 'red' })
    expect(fc.features[0].properties).toEqual({ color: 'green', base_height: 0, height: 2.85, inside: true })
    expect(fc.features.every((x) => x.properties!.color === 'green')).toBe(true)
  })
})

test('80 × 80 m on a 30 m road: the FAR-sized tower fits the envelope', () => {
  const { a } = run([[0, 0], [80, 0], [80, 80], [0, 80]], 30)
  expect(a.floors.every((f) => f.inside)).toBe(true)
  expect(check(a, 'envelope').pass).toBe(true)
  expect(a.gfaM2).toBeGreaterThan(0.95 * 7 * 6400)
  // The podium leaves the required open space (BMA56 cl.15–17), so every check passes.
  expect(a.checks.filter((c) => !c.pass).map((c) => c.id)).toEqual([])
})

test('15 m deep plot: A is infeasible as too narrow for a tower, B still fits', () => {
  const { a, b } = run([[0, 0], [60, 0], [60, 15], [0, 15]], 12)
  expect(a.floors).toEqual([])
  expect(check(a, 'envelope').pass).toBe(false)
  expect(check(a, 'envelope').why.en).toContain('too narrow for a tower after the 6 m setback (MR33 cl.4)')
  expect(b.floors.every((f) => f.inside)).toBe(true)
})

test('every floor of both designs fits the envelope on assorted plots', () => {
  const plots: [[number, number][], number][] = [
    [square, 12], [square, 8], [[[0, 0], [80, 0], [80, 80], [0, 80]], 30], [[[0, 0], [70, 10], [60, 70], [-5, 60]], 20],
  ]
  for (const [pts, W] of plots) for (const d of Object.values(run(pts, W))) expect(d.floors.every((f) => f.inside)).toBe(true)
})

test('big plot: B gets a courtyard and keeps the open space', () => {
  const { b } = run([[0, 0], [80, 0], [80, 80], [0, 80]], 30)
  expect(b.floors[0].rings[0]).toHaveLength(2) // outer ring + courtyard hole
  expect(check(b, 'openSpace').pass).toBe(true)
  expect(b.gfaM2).toBeLessThan(10_000)
})

test('L-shaped plot never throws, for every road edge', () => {
  const L: [number, number][] = [[0, 0], [40, 0], [40, 15], [15, 15], [15, 40], [0, 40]]
  for (let edge = 0; edge < L.length; edge++) {
    const { a, b } = run(L, 12, edge)
    for (const d of [a, b]) {
      expect(d.checks).toHaveLength(6)
      expect(Number.isFinite(d.gfaM2)).toBe(true)
    }
  }
})

test('no buildable footprint: empty floors and failing checks, no throw', () => {
  const { a, b } = run([[0, 0], [3, 0], [3, 3], [0, 3]], 8)
  for (const d of [a, b]) {
    expect(d.floors).toEqual([])
    expect(check(d, 'envelope').pass).toBe(false)
    expect(check(d, 'envelope').why.en).toMatch(/no room/)
  }
})

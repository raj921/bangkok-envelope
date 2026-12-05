import { areaD, differenceD, FillRule } from 'clipper2-ts'
import fc from 'fast-check'
import { expect, test } from 'vitest'
import { netArea } from './frame'
import { largestRect, type Rect } from './largestRect'

const box = (r: Rect) => [{ x: r.x0, y: r.y0 }, { x: r.x1, y: r.y0 }, { x: r.x1, y: r.y1 }, { x: r.x0, y: r.y1 }]

// Near-regular convex polygons: n ≥ 4 corners with at most ±20% angle jitter keep the
// inradius ≥ 0.45 r, so r ≥ 6 m guarantees an inscribed circle wider than 2 m.
const convex = fc
  .record({
    n: fc.integer({ min: 4, max: 8 }),
    r: fc.double({ min: 6, max: 60, noNaN: true }),
    jitter: fc.array(fc.double({ min: -0.2, max: 0.2, noNaN: true }), { minLength: 8, maxLength: 8 }),
    cx: fc.double({ min: -50, max: 50, noNaN: true }),
  })
  .map(({ n, r, jitter, cx }) =>
    Array.from({ length: n }, (_, i) => {
      const t = ((i + jitter[i]) * 2 * Math.PI) / n
      return { x: cx + r * Math.cos(t), y: r * Math.sin(t) }
    }),
  )

test('largestRect is always inside the polygon and non-empty for fat convex polygons', () => {
  fc.assert(
    fc.property(convex, fc.double({ min: 2, max: 80, noNaN: true }), (poly, cap) => {
      const r = largestRect([poly], cap, cap)
      expect(r).not.toBeNull()
      expect(Math.abs(areaD(box(r!)))).toBeGreaterThan(0)
      expect(r!.x1 - r!.x0).toBeLessThanOrEqual(cap + 1e-9)
      expect(r!.y1 - r!.y0).toBeLessThanOrEqual(cap + 1e-9)
      expect(netArea(differenceD([box(r!)], [poly], FillRule.NonZero, 3))).toBeLessThan(1e-3)
    }),
    { numRuns: 150 },
  )
})

test('largestRect finds the full rectangle inside an inset square, and avoids an L notch', () => {
  const sq = largestRect([[{ x: 0, y: 0 }, { x: 28, y: 0 }, { x: 28, y: 28 }, { x: 0, y: 28 }]])!
  expect((sq.x1 - sq.x0) * (sq.y1 - sq.y0)).toBeGreaterThan(0.95 * 784)
  const L = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 15 }, { x: 15, y: 15 }, { x: 15, y: 40 }, { x: 0, y: 40 }]
  const r = largestRect([L])!
  expect(netArea(differenceD([box(r)], [L], FillRule.NonZero, 3))).toBeLessThan(1e-3)
  expect((r.x1 - r.x0) * (r.y1 - r.y0)).toBeGreaterThan(0.9 * 600)
})

test('largestRect returns null for an empty or sliver input', () => {
  expect(largestRect([])).toBeNull()
  expect(largestRect([[{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0.1 }]])).toBeNull()
})

import { EndType, FillRule, inflatePathsD, intersectD, JoinType, type PathD, type PathsD } from 'clipper2-ts'
import { netArea } from './frame'

export const FIRE_ROAD_M = 6 // paved, uncovered, all round a high-rise (MR33 cl.3; interpretation I6: may lie in the 6 m ring, full loop)

const inset = (p: PathsD, d: number) => (d ? inflatePathsD(p, -d, JoinType.Miter, EndType.Polygon, 2, 3) : p)

/**
 * Pull a footprint in from its edges, as little as possible, until `ok` holds (or nothing is left).
 * `ok` must get easier as the footprint shrinks (area caps, open space), which makes bisection valid.
 */
export function shrinkUntil(base: PathsD, ok: (p: PathsD) => boolean): PathsD {
  const good = (p: PathsD) => !p.length || ok(p)
  if (good(base)) return base
  let lo = 0
  let hi = 1
  while (!good(inset(base, hi))) [lo, hi] = [hi, hi * 2] // ends: a big enough inset is empty
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2
    if (good(inset(base, mid))) hi = mid
    else lo = mid
  }
  return inset(base, hi)
}

/** Land left for planting around a high-rise: the plot minus the building and its fire-road loop. */
export const plantableAroundTower = (footprint: PathsD, plot: PathD, landM2: number) =>
  landM2 - netArea(intersectD(inflatePathsD(footprint, FIRE_ROAD_M, JoinType.Round, EndType.Polygon, 2, 3, 0.1), [plot], FillRule.NonZero, 3))

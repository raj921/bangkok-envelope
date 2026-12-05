import {
  areaD, differenceD, EndType, FillRule, inflatePathsD, intersectD, JoinType,
  type PathD, type PathsD, type PointD,
} from 'clipper2-ts'

const PRECISION = 3 // millimetres, coordinates are local metres
const ARC_TOL_M = 0.05 // round ends within 5 cm of a true arc: far fewer vertices, same envelope to the eye
const FAR = 1e5 // half-plane extent in metres, far beyond any plot

// Clipper returns outer rings and holes with opposite winding, so signed areas net holes out.
export const areaOf = (paths: PathsD) => Math.abs(paths.reduce((s, p) => s + areaD(p), 0))

// Plot minus each edge buffered as an open path; round ends keep the distance at reflex corners.
export function insetByEdges(plot: PathD, dist: number[]): PathsD {
  const n = plot.length
  const cuts = plot.flatMap((a, i) =>
    dist[i] > 0 ? inflatePathsD([[a, plot[(i + 1) % n]]], dist[i], JoinType.Round, EndType.Round, 2, PRECISION, ARC_TOL_M) : [],
  )
  return cuts.length ? differenceD([plot], cuts, FillRule.NonZero, PRECISION) : [plot]
}

// Keep the part of `paths` at least d from line a→b on the `inward` side (unit normal).
export function clipHalfPlane(paths: PathsD, a: PointD, b: PointD, inward: PointD, d: number): PathsD {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len }
  const at = (t: number, s: number) => ({ x: a.x + u.x * t + inward.x * s, y: a.y + u.y * t + inward.y * s })
  const half = [at(-FAR, d), at(FAR, d), at(FAR, d + FAR), at(-FAR, d + FAR)]
  return intersectD(paths, [half], FillRule.NonZero, PRECISION)
}

// Unit normal of edge a→b pointing into a ring of the given signed area (positive = counter-clockwise).
export function inwardNormal(a: PointD, b: PointD, signedArea: number): PointD {
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const left = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len }
  return signedArea > 0 ? left : { x: -left.x, y: -left.y }
}

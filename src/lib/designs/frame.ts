import { areaD, areaPathsD, FillRule, intersectD, type PathD, type PathsD, type PointD } from 'clipper2-ts'
import type { EnvelopeInput } from '../envelope'
import { inwardNormal } from '../envelope/offset'
import { originOf, toLngLat, toMetres, type Origin } from '../envelope/project'

// Road-edge frame: x runs along the road edge, y is the distance into the plot from the road line.
export type Frame = {
  origin: Origin
  plot: PathD // the plot in local metres, open ring
  roadEdgeM: number
  toFrame: (p: PointD) => PointD
  fromFrame: (q: PointD) => PointD
}

// Same projection computeEnvelope uses, so design floors and envelope slabs share one metre grid.
export function frameOf(input: EnvelopeInput): Frame {
  const raw = input.plot.coordinates[0]
  const closed = raw[0][0] === raw.at(-1)![0] && raw[0][1] === raw.at(-1)![1]
  const ring = closed ? raw.slice(0, -1) : raw
  const origin = originOf(ring)
  const plot = ring.map((p) => toMetres(p, origin))
  const a = plot[input.roadEdge]
  const b = plot[(input.roadEdge + 1) % plot.length]
  const roadEdgeM = Math.hypot(b.x - a.x, b.y - a.y)
  const u = { x: (b.x - a.x) / roadEdgeM, y: (b.y - a.y) / roadEdgeM }
  const n = inwardNormal(a, b, areaD(plot))
  return {
    origin,
    plot,
    roadEdgeM,
    toFrame: (p) => ({ x: (p.x - a.x) * u.x + (p.y - a.y) * u.y, y: (p.x - a.x) * n.x + (p.y - a.y) * n.y }),
    fromFrame: (q) => ({ x: a.x + q.x * u.x + q.y * n.x, y: a.y + q.x * u.y + q.y * n.y }),
  }
}

// Signed sum, so courtyard holes (negative rings) subtract; envelope's areaOf adds them.
export const netArea = (paths: PathsD) => Math.abs(areaPathsD(paths))

// Even-odd point test over every ring, so holes count as outside.
export function pointIn(p: PointD, paths: PathsD): boolean {
  let inside = false
  for (const ring of paths)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i]
      const b = ring[j]
      if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
    }
  return inside
}

// Envelope Slab.rings (lng/lat, closed) back to local metre paths.
export const fromRings = (rings: number[][][][], o: Origin): PathsD =>
  rings.flatMap((poly) => poly.map((r) => r.slice(0, -1).map((p) => toMetres(p, o))))

// Clip a floor to the envelope slab at its height, so every floor fits by construction.
export const clipToSlab = (parts: PathsD, slab: { rings: number[][][][] }, o: Origin): PathsD =>
  intersectD(parts, fromRings(slab.rings, o), FillRule.NonZero, 3)

// Clipper output (outers positive, holes negative) to lng/lat polygons with their holes attached.
export function toRings(paths: PathsD, o: Origin): number[][][][] {
  const close = (p: PathD) => [...p, p[0]].map((pt) => toLngLat(pt, o))
  const outers = paths.filter((p) => areaD(p) > 0)
  const holes = paths.filter((p) => areaD(p) < 0)
  return outers.map((outer) => [outer, ...holes.filter((h) => pointIn(h[0], [outer]))].map(close))
}

import { areaD, type PathD, type PathsD } from 'clipper2-ts'
import { areaOf, clipHalfPlane, insetByEdges, inwardNormal } from './offset'
import { FLOOR_M, heightPlaneSetback, MAX_SLABS } from './setbacks'

export type SlabM = { base: number; top: number; parts: PathsD; areaM2: number }

export type SlabInput = {
  plot: PathD // local metres, open ring (no repeated closing point)
  roadEdge: number
  roadWidth: number
  setbacksAt: (top: number) => number[] // one distance per edge, at slab top height
  maxTop: number
}

const MIN_AREA_M2 = 0.01

export function buildSlabs({ plot, roadEdge, roadWidth, setbacksAt, maxTop }: SlabInput): SlabM[] {
  const a = plot[roadEdge]
  const b = plot[(roadEdge + 1) % plot.length]
  const inward = inwardNormal(a, b, areaD(plot))
  const slabs: SlabM[] = []
  let key = ''
  let inset: PathsD = []
  for (let k = 0; k < MAX_SLABS; k++) {
    const base = k * FLOOR_M
    const top = base + FLOOR_M
    if (top > maxTop) break
    const d = setbacksAt(top)
    if (d.join() !== key) [key, inset] = [d.join(), insetByEdges(plot, d)] // high-rise: same 6 m ring at every level
    let parts = inset
    const plane = heightPlaneSetback(top, roadWidth)
    // Only clip once the plane binds, so plot parts behind a concave road edge survive low slabs.
    if (plane > 0) parts = clipHalfPlane(parts, a, b, inward, plane)
    const areaM2 = areaOf(parts)
    if (areaM2 < MIN_AREA_M2) break
    slabs.push({ base, top, parts, areaM2 })
  }
  return slabs
}

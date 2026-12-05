import { differenceD, EndType, FillRule, inflatePathsD, JoinType, type PathsD } from 'clipper2-ts'
import type { Envelope, EnvelopeInput } from '../envelope'
import { FLOOR_M } from '../envelope/setbacks'
import { BUILDING_TYPES, ZONES } from '../rules'
import { clipToSlab, type Frame, fromRings, netArea } from './frame'
import { shrinkUntil } from './ground'
import type { FloorM } from './types'

const MAX_FLOORS = 7 // top at 21 m, under the 23 m high-rise line (MR33 cl.1)
const WING_M = 12 // courtyard = footprint inset by one wing depth
const MIN_COURT_M2 = 150 // smaller than ~12 × 12 m is a light well, not a courtyard

const inset = (p: PathsD, d: number) => inflatePathsD(p, -d, JoinType.Miter, EndType.Polygon, 2, 3)

// Straight-walled block: one footprint for every floor, taken from the highest envelope slab it
// uses (the strictest one), pulled in until it leaves the open space and fits under the floor-area cap.
export function designB(env: Envelope, input: EnvelopeInput, f: Frame): FloorM[] {
  const slabs = env.low.slabs
  if (!slabs.length) return []
  const target = env.low.gfaCapM2 // min(FAR × land, 9,999 m²)
  const top = slabs[Math.min(MAX_FLOORS, slabs.length) - 1]
  const base = fromRings(top.rings, f.origin)
  const openNeed = Math.max(ZONES[input.zone].osr * target, BUILDING_TYPES[input.buildingType].minOpenSpace * env.landM2)
  // At least one whole floor must fit under the cap (an office road tier can be 1,000 m²).
  let fp = shrinkUntil(base, (p) => netArea(p) <= Math.min(env.landM2 - openNeed, target))
  if (!fp.length) return []
  const court = inset(fp, WING_M)
  if (netArea(court) >= MIN_COURT_M2) fp = differenceD(fp, court, FillRule.NonZero, 3)
  const a = netArea(fp)
  const n = Math.min(MAX_FLOORS, slabs.length, Math.max(1, Math.floor(target / a)))
  return Array.from({ length: n }, (_, k) => ({ index: k, base: k * FLOOR_M, top: (k + 1) * FLOOR_M, parts: clipToSlab(fp, slabs[k], f.origin) }))
}

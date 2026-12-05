import type { PathD } from 'clipper2-ts'
import type { BuildingType, Zone } from '../rules'
import { lower, planCap, type Cap } from './gfa'
import { toLngLat, type Origin } from './project'
import { FLOOR_M, HIGH_SETBACK, lowOtherSetback, lowRoadSetback } from './setbacks'
import { buildSlabs, type SlabM } from './slabs'

export type Slab = { base: number; top: number; rings: number[][][][]; areaM2: number }

export type Branch = {
  kind: 'low' | 'high'
  feasible: boolean
  reasons: string[]
  slabs: Slab[]
  envelopeAreaM2: number
  gfaCapM2: number
  maxGfaM2: number
}

export type Ctx = {
  plot: PathD // local metres, open ring
  origin: Origin
  roadEdge: number
  roadWidth: number
  roadEdgeM: number
  landM2: number
  zone: Zone
  buildingType: BuildingType
}

const LOW_RISE_LIMIT_M = 23 // high-rise starts at 23 m roof height (MR33)
const LOW_MAX_TOP = Math.ceil(LOW_RISE_LIMIT_M / FLOOR_M) * FLOOR_M - FLOOR_M // largest multiple of 3 below 23

const toSlab = (s: SlabM, o: Origin): Slab => ({
  base: s.base,
  top: s.top,
  areaM2: s.areaM2,
  rings: s.parts.map((p) => [[...p, p[0]].map((pt) => toLngLat(pt, o))]),
})

function finish(kind: Branch['kind'], ctx: Ctx, feasible: boolean, cap: Cap, slabsM: SlabM[]): Branch {
  const envelopeAreaM2 = slabsM.reduce((s, x) => s + x.areaM2, 0)
  const reasons = [...cap.reasons]
  if (!slabsM.length) reasons.push('setbacks leave no buildable footprint')
  return {
    kind,
    feasible: feasible && slabsM.length > 0,
    reasons,
    slabs: slabsM.map((s) => toSlab(s, ctx.origin)),
    envelopeAreaM2,
    gfaCapM2: cap.capM2,
    maxGfaM2: Math.min(cap.capM2, envelopeAreaM2),
  }
}

export function lowRise(ctx: Ctx): Branch {
  const { plot, roadEdge, roadWidth: W } = ctx
  const cap = lower(planCap(ctx.zone, ctx.buildingType, W, ctx.landM2), 9_999, 'stays under 10,000 m² to avoid extra-large building rules (MR33 cl.1)')
  const at = (h: number) => plot.map((_, i) => (i === roadEdge ? lowRoadSetback(W) : lowOtherSetback(h)))
  // Side distances follow the whole building's height (MR55 cl.50, BMA 2544 cl.54–55), so find the
  // tallest slab stack first, then keep that height's distances at every level.
  const tallest = buildSlabs({ plot, roadEdge, roadWidth: W, maxTop: LOW_MAX_TOP, setbacksAt: at }).at(-1)?.top ?? 0
  const slabs = buildSlabs({ plot, roadEdge, roadWidth: W, maxTop: LOW_MAX_TOP, setbacksAt: () => at(tallest) })
  return finish('low', ctx, true, { ...cap, reasons: [...cap.reasons, `roof below ${LOW_RISE_LIMIT_M} m (MR33 cl.1)`] }, slabs)
}

export function highRise(ctx: Ctx): Branch {
  const { plot, roadEdge, roadWidth: W, landM2 } = ctx
  const blockers: string[] = []
  if (W < 10) blockers.push(`high-rise needs a road at least 10 m wide, have ${W} m (MR33 cl.2)`)
  if (ctx.roadEdgeM < 12) blockers.push(`high-rise needs at least 12 m of road frontage, have ${ctx.roadEdgeM.toFixed(1)} m (MR33 cl.2)`)
  let cap = lower(planCap(ctx.zone, ctx.buildingType, W, landM2), 10 * landM2, 'floor area at most 10 × land (MR33 cl.5)')
  if (cap.capM2 > 30_000 && W < 18) cap = lower(cap, 30_000, 'over 30,000 m² needs an 18 m road (MR33 cl.2)')
  const slabs = buildSlabs({
    plot, roadEdge, roadWidth: W, maxTop: Infinity,
    setbacksAt: () => plot.map(() => HIGH_SETBACK),
  })
  return finish('high', ctx, blockers.length === 0, { ...cap, reasons: [...blockers, ...cap.reasons] }, slabs)
}

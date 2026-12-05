import { differenceD, FillRule } from 'clipper2-ts'
import type { Branch, Envelope, EnvelopeInput } from '../envelope'
import { checksFor } from './checks'
import { designA } from './designA'
import { designB } from './designB'
import { type Frame, frameOf, fromRings, netArea, toRings } from './frame'
import type { Bilingual, Design, FloorM } from './types'
import { plantableAroundTower } from './ground'

export { designToGeoJSON } from './geojson'
export type { Check, Design, Floor } from './types'

const INSIDE_TOL_M2 = 0.1 // clipper rounds to the millimetre

// A floor is inside when nothing of it lies outside the envelope slab at the same base height.
function inside(fl: FloorM, branch: Branch, f: Frame): boolean {
  const slab = branch.slabs.find((s) => Math.abs(s.base - fl.base) < 1e-6)
  if (!slab) return false
  return netArea(differenceD(fl.parts, fromRings(slab.rings, f.origin), FillRule.NonZero, 3)) < INSIDE_TOL_M2
}

function build(id: Design['id'], name: string, branch: Branch, floorsM: FloorM[], env: Envelope, input: EnvelopeInput, f: Frame, blocker?: Bilingual): Design {
  const floors = floorsM.map((fl) => ({
    index: fl.index, base: fl.base, top: fl.top,
    rings: toRings(fl.parts, f.origin),
    areaM2: netArea(fl.parts),
    inside: inside(fl, branch, f),
  }))
  const footprintM2 = floors[0]?.areaM2 ?? 0
  const facts = {
    id, branch: branch.kind, floors,
    gfaM2: floors.reduce((s, x) => s + x.areaM2, 0),
    heightM: floors.at(-1)?.top ?? 0,
    footprintM2,
    openSpaceM2: env.landM2 - footprintM2,
    plantableM2: branch.kind === 'high' && floorsM.length ? plantableAroundTower(floorsM[0].parts, f.plot, env.landM2) : env.landM2 - footprintM2,
  }
  return { ...facts, name, checks: checksFor(facts, env, input, f, blocker) }
}

// Two concept massings for the plot, each with its own pass/fail checklist. Never throws on a
// valid envelope: a branch with no slabs yields a design with no floors and failing checks.
export function computeDesigns(env: Envelope, input: EnvelopeInput): Design[] {
  const f = frameOf(input)
  const a = designA(env, f)
  return [
    build('A', 'Tower + podium', env.high, a.floors, env, input, f, a.blocker),
    build('B', 'Mid-rise block', env.low, designB(env, input, f), env, input, f),
  ]
}

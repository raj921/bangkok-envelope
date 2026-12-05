import { areaD, type PathD, type PathsD } from 'clipper2-ts'
import type { Envelope } from '../envelope'
import { FLOOR_M } from '../envelope/setbacks'
import { clipToSlab, type Frame, fromRings, netArea } from './frame'
import { largestRect } from './largestRect'
import { plantableAroundTower, shrinkUntil } from './ground'
import type { Bilingual, FloorM } from './types'

const PODIUM_FLOORS = 2
const TOWER_MAX_M = 40 // longer than this and it reads as a slab, not a tower
const TOWER_SHARE = { max: 0.45, aim: 0.4 } // of the podium footprint
const MIN_PLATE_M2 = 250 // smallest usable tower floor (core + flats)
const MIN_PLATE_SHARE = 0.4 // stop stepping once a floor is under 40% of the base plate

// Tower plate: largest road-parallel rectangle in the podium, shrunk to ~40% of it, pushed to the
// rear of that rectangle because the height plane rises away from the road.
export function towerPlate(podium: PathsD, f: Frame): PathD | null {
  const r = largestRect(podium.map((p) => p.map(f.toFrame)), TOWER_MAX_M, TOWER_MAX_M)
  if (!r) return null
  let w = r.x1 - r.x0
  let d = r.y1 - r.y0
  const fp = netArea(podium)
  if (w * d > TOWER_SHARE.max * fp) {
    const k = Math.sqrt((TOWER_SHARE.aim * fp) / (w * d))
    w *= k
    d *= k
  }
  const cx = (r.x0 + r.x1) / 2
  const plate = [
    { x: cx - w / 2, y: r.y1 - d }, { x: cx + w / 2, y: r.y1 - d },
    { x: cx + w / 2, y: r.y1 }, { x: cx - w / 2, y: r.y1 },
  ].map(f.fromFrame)
  return areaD(plate) < 0 ? plate.reverse() : plate // the frame can be mirrored
}

export const NARROW: Bilingual = {
  en: 'The plot is too narrow for a tower after the 6 m setback (MR33 cl.4); use the mid-rise design.',
  th: 'ที่ดินแคบเกินกว่าจะสร้างอาคารสูงได้หลังเว้นระยะร่น 6 ม. รอบอาคาร (กฎกระทรวงฉบับที่ 33 ข้อ 4) ให้ใช้แบบอาคารไม่เกิน 23 ม.',
}

// Smallest pull-in of the ground floor that leaves the open space (BMA56 cl.15–17), half of it plantable
// outside the fire-road loop (MR33 cl.3), and room for both podium floors plus a tower under the cap.
function podiumFor(env: Envelope, f: Frame): PathsD {
  const ground = fromRings(env.high.slabs[0].rings, f.origin)
  const maxM2 = Math.min(env.landM2 - env.openSpaceRequiredM2, env.high.gfaCapM2 / (PODIUM_FLOORS + 1))
  return shrinkUntil(ground, (p) => netArea(p) <= maxM2 && plantableAroundTower(p, f.plot, env.landM2) >= env.permeableRequiredM2)
}

// Stepped tower: each floor is the plate clipped to the envelope slab at its height, stacked until
// the floor-area budget is used or the stepped plate gets too small to be a usable floor.
export function designA(env: Envelope, f: Frame): { floors: FloorM[]; blocker?: Bilingual } {
  const slabs = env.high.slabs
  if (!slabs.length) return { floors: [] }
  const podium = podiumFor(env, f)
  const plate = towerPlate(podium, f)
  const plateM2 = plate ? netArea([plate]) : 0
  if (plateM2 < MIN_PLATE_M2) return { floors: [], blocker: NARROW }
  const target = env.high.gfaCapM2 // min(FAR × land, MR33 caps)
  const floors: FloorM[] = []
  let gfa = 0
  for (let k = 0; k < slabs.length; k++) {
    const parts = clipToSlab(k < PODIUM_FLOORS ? podium : [plate!], slabs[k], f.origin)
    const a = netArea(parts)
    if (k >= PODIUM_FLOORS && (a < MIN_PLATE_M2 || a < MIN_PLATE_SHARE * plateM2)) break
    if (gfa + a > target) break
    floors.push({ index: k, base: k * FLOOR_M, top: (k + 1) * FLOOR_M, parts })
    gfa += a
  }
  return { floors }
}

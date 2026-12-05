import { BUILDING_TYPES, ZONES, type BuildingType, type Zone } from '../rules'

export type Cap = { capM2: number; reasons: string[] }

// Applies a cap if it is lower than the current one, recording why.
export const lower = (c: Cap, capM2: number, reason: string): Cap =>
  capM2 < c.capM2 ? { capM2, reasons: [...c.reasons, reason] } : c

// FAR × land (BMA56 cl.15–17), then office road tiers: floor area above overM2 needs W ≥ minRoadM.
export function planCap(zone: Zone, type: BuildingType, W: number, landM2: number): Cap {
  const far = ZONES[zone].far
  let cap: Cap = { capM2: far * landM2, reasons: [`FAR ${far} × land caps floor area (BMA56 cl.15–17)`] }
  const tiers: readonly { overM2: number; minRoadM: number }[] = BUILDING_TYPES[type].roadTiers[zone as never] ?? []
  for (const t of tiers) {
    if (W >= t.minRoadM) continue
    const need = Number.isFinite(t.minRoadM) ? `needs a ${t.minRoadM} m road` : 'is not allowed in this zone'
    cap = lower(cap, t.overM2, `${BUILDING_TYPES[type].label} floor area over ${t.overM2} m² ${need} (BMA56 cl.15–17)`)
  }
  return cap
}

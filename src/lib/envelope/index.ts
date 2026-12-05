import { areaD } from 'clipper2-ts'
import type { Polygon } from 'geojson'
import { BUILDING_TYPES, ZONES, type BuildingType, type Zone } from '../rules'
import { highRise, lowRise, type Branch } from './branches'
import { originOf, toMetres } from './project'

export { toGeoJSON, ENVELOPE_COLOR } from './geojson'
export type { Branch, Slab } from './branches'

export type EnvelopeInput = { plot: Polygon; roadEdge: number; roadWidth: number; zone: Zone; buildingType: BuildingType }

export type Envelope = {
  ok: true
  landM2: number
  openSpaceRequiredM2: number
  permeableRequiredM2: number
  low: Branch
  high: Branch
  best: 'low' | 'high' | null // null when neither branch is feasible
}

export type EnvelopeError = { ok: false; error: string }

const fail = (error: string): EnvelopeError => ({ ok: false, error })

export function computeEnvelope(input: EnvelopeInput): Envelope | EnvelopeError {
  const { plot, roadEdge, roadWidth, zone, buildingType } = input
  const raw = plot?.type === 'Polygon' ? plot.coordinates?.[0] : undefined
  if (!Array.isArray(raw)) return fail('Plot must be a GeoJSON Polygon.')
  if (!raw.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])))
    return fail('Plot coordinates must be finite numbers.')
  const closed = raw.length > 0 && raw[0][0] === raw.at(-1)![0] && raw[0][1] === raw.at(-1)![1]
  const ring = closed ? raw.slice(0, -1) : raw // open ring: edge i runs ring[i] → ring[i + 1]
  if (new Set(ring.map((p) => `${p[0]},${p[1]}`)).size < 3) return fail('Plot needs at least 3 distinct corners.')
  if (!Number.isInteger(roadEdge) || roadEdge < 0 || roadEdge >= ring.length) return fail('Road edge is not an edge of the plot.')
  if (!Number.isFinite(roadWidth) || roadWidth <= 0) return fail('Road width must be a positive number of metres.')
  if (!(zone in ZONES)) return fail(`Unknown zone ${zone}.`)
  if (!(buildingType in BUILDING_TYPES)) return fail(`Unknown building type ${buildingType}.`)

  const origin = originOf(ring)
  const plotM = ring.map((p) => toMetres(p, origin))
  const landM2 = Math.abs(areaD(plotM))
  if (!(landM2 > 1)) return fail('Plot has no area.')
  const a = plotM[roadEdge]
  const b = plotM[(roadEdge + 1) % plotM.length]
  const roadEdgeM = Math.hypot(b.x - a.x, b.y - a.y)
  if (!(roadEdgeM > 0)) return fail('Road edge has zero length.')

  const ctx = { plot: plotM, origin, roadEdge, roadWidth, roadEdgeM, landM2, zone, buildingType }
  const low = lowRise(ctx)
  const high = highRise(ctx)
  const feasible = [low, high].filter((x) => x.feasible).sort((x, y) => y.maxGfaM2 - x.maxGfaM2)
  const best = feasible[0]?.kind ?? null
  const chosenGfa = feasible[0]?.maxGfaM2 ?? 0
  const openSpaceRequiredM2 = Math.max(ZONES[zone].osr * chosenGfa, BUILDING_TYPES[buildingType].minOpenSpace * landM2)
  // Half the open space must be permeable ground (BMA56 cl.15–17).
  return { ok: true, landM2, openSpaceRequiredM2, permeableRequiredM2: 0.5 * openSpaceRequiredM2, low, high, best }
}

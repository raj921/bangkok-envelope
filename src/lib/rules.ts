// Zone limits from the 2013 Bangkok Comprehensive Plan (BMA56 cl.15–17), still in force.
// The draft 4th revision renumbers zones (old ย.9 ≈ draft ย.13), so never map these labels onto draft values.
// osr = minimum open space as a share of total floor area.
export const ZONES = {
  'ย.8': { far: 6, osr: 0.05 },
  'ย.9': { far: 7, osr: 0.045 },
  'ย.10': { far: 8, osr: 0.04 },
} as const

export type Zone = keyof typeof ZONES

// Floor area above overM2 needs a public road at least minRoadM wide (right-of-way), or a
// mass-transit station within 500 m (BMA56 cl.15–17). Infinity means the size is not allowed.
type RoadTier = { overM2: number; minRoadM: number }

type BuildingRules = {
  label: string
  minOpenSpace: number // share of land (BMA ordinance 2544 cl.52(1)–(2))
  roadTiers: Partial<Record<Zone, RoadTier[]>>
}

export const BUILDING_TYPES = {
  condo: { label: 'Condominium', minOpenSpace: 0.3, roadTiers: {} },
  office: {
    label: 'Office',
    minOpenSpace: 0.1,
    roadTiers: {
      'ย.8': [
        { overM2: 1_000, minRoadM: 12 },
        { overM2: 2_000, minRoadM: 16 },
        { overM2: 5_000, minRoadM: 30 },
        { overM2: 10_000, minRoadM: Infinity },
      ],
      'ย.9': [{ overM2: 10_000, minRoadM: 16 }],
      'ย.10': [{ overM2: 10_000, minRoadM: 12 }],
    },
  },
} satisfies Record<string, BuildingRules>

export type BuildingType = keyof typeof BUILDING_TYPES

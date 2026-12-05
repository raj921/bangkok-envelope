import { expect, test } from 'vitest'
import { computeDesigns } from './designs'
import { computeEnvelope, type EnvelopeInput } from './envelope'
import { plotFromMetres } from './envelope/testPlot'
import type { BuildingType, Zone } from './rules'

// Golden test: the numbers a user sees for four reference plots, frozen. A change to any rule, setback
// or design step that moves one of them fails here; update the snapshot (vitest -u) only on purpose,
// and say in the commit which rule changed the result.
const CASES: [string, [number, number][], number, Zone, BuildingType][] = [
  ['40 × 40 m, 12 m road', [[-20, -20], [20, -20], [20, 20], [-20, 20]], 12, 'ย.9', 'condo'],
  ['80 × 80 m, 30 m road', [[0, 0], [80, 0], [80, 80], [0, 80]], 30, 'ย.9', 'condo'],
  ['L-shape, 8 m soi', [[0, 0], [60, 0], [60, 25], [25, 25], [25, 60], [0, 60]], 8, 'ย.8', 'condo'],
  ['office, 45 × 45 m, 8 m road', [[0, 0], [45, 0], [45, 45], [0, 45]], 8, 'ย.8', 'office'],
]

const r = Math.round
test.each(CASES)('%s', (_, pts, roadWidth, zone, buildingType) => {
  const input: EnvelopeInput = { plot: plotFromMetres(pts), roadEdge: 0, roadWidth, zone, buildingType }
  const env = computeEnvelope(input)
  if (!env.ok) throw new Error(env.error)
  const summary = {
    land: r(env.landM2),
    best: env.best,
    low: { cap: r(env.low.gfaCapM2), max: r(env.low.maxGfaM2), slabs: env.low.slabs.length },
    high: { cap: r(env.high.gfaCapM2), max: r(env.high.maxGfaM2), slabs: env.high.slabs.length },
    designs: computeDesigns(env, input).map((d) => `${d.id}: ${d.floors.length} floors, ${r(d.heightM)} m, ${r(d.gfaM2)} m², fails [${d.checks.filter((c) => !c.pass).map((c) => c.id)}]`),
  }
  expect(summary).toMatchSnapshot()
})

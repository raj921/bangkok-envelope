import { expect, test } from 'vitest'
import { computeDesigns } from '../designs'
import { computeEnvelope, type Envelope, type EnvelopeInput } from './index'
import { plotFromMetres } from './testPlot'

// The page recomputes envelope + designs on every corner drag and width keystroke, so a warm
// recompute on a busy 60-corner plot must stay well under a frame budget a user would notice.
const ngon = (n: number, r: (i: number) => number): [number, number][] =>
  Array.from({ length: n }, (_, i) => [r(i) * Math.cos((2 * Math.PI * i) / n), r(i) * Math.sin((2 * Math.PI * i) / n)])

test('60-corner 1 ha plot: a warm recompute of envelope + designs takes under 300 ms', () => {
  const input: EnvelopeInput = { plot: plotFromMetres(ngon(60, (i) => (i % 2 ? 45 : 65))), roadEdge: 0, roadWidth: 30, zone: 'ย.9', buildingType: 'condo' }
  const once = () => {
    const t = performance.now()
    computeDesigns(computeEnvelope(input) as Envelope, input)
    return performance.now() - t
  }
  once() // first call pays for JIT warm-up, which a user sees once per visit
  expect(Math.min(once(), once())).toBeLessThan(300)
}, 30_000)

import { expect, test } from 'vitest'
import type { TerraDraw } from 'terra-draw'
import { currentPlot } from './draw'

const snap = (features: unknown[]) => ({ getSnapshot: () => features }) as unknown as Pick<TerraDraw, 'getSnapshot'>
const poly = { id: 'p', type: 'Feature', properties: { mode: 'polygon' }, geometry: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] } }
const marker = { id: 'm', type: 'Feature', properties: { mode: 'polygon' }, geometry: { type: 'Point', coordinates: [0, 0] } }

test('ignores the point markers polygon mode keeps beside the plot', () => {
  expect(currentPlot(snap([marker, poly]))?.id).toBe('p')
  expect(currentPlot(snap([marker]))).toBeUndefined()
})

test('ignores a polygon still being drawn', () => {
  expect(currentPlot(snap([{ ...poly, properties: { mode: 'polygon', currentlyDrawing: true } }]))).toBeUndefined()
})

import { expect, test } from 'vitest'
import { frontageRoad } from './road'

// ~44 m square near Asok; 1e-4° ≈ 11 m.
const ring = [[100.56, 13.74], [100.5604, 13.74], [100.5604, 13.7404], [100.56, 13.7404], [100.56, 13.74]]
const east = { coords: [[100.56055, 13.739], [100.56055, 13.741]], cls: 'primary', name: 'Asok' } // ~16 m off the east edge
const southLane = { coords: [[100.559, 13.7399], [100.561, 13.7399]], cls: 'service' } // ~11 m off the south edge

test('a wide road beats a nearer service lane', () => {
  expect(frontageRoad(ring, [southLane, east])).toEqual({ edge: 1, width: 30, name: 'Asok' })
})

test('falls back to the lane when it is the only road touching', () => {
  expect(frontageRoad(ring, [southLane])).toEqual({ edge: 0, width: 6, name: null })
})

test('returns null when no road is within reach or classes are unknown', () => {
  const narrowFar = { coords: [[100.5608, 13.739], [100.5608, 13.741]], cls: 'service' } // ~43 m off: beyond 3 + 15
  expect(frontageRoad(ring, [narrowFar])).toBeNull()
  expect(frontageRoad(ring, [{ coords: [[100.5605, 13.739], [100.5605, 13.741]], cls: 'path' }])).toBeNull()
})

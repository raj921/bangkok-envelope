import { expect, test } from 'vitest'
import { frontageRoad } from './road'

// ~44 m square near Asok; 1e-4° ≈ 11 m.
const ring = [[100.56, 13.74], [100.5604, 13.74], [100.5604, 13.7404], [100.56, 13.7404], [100.56, 13.74]]
const east = { coords: [[100.56055, 13.739], [100.56055, 13.741]], cls: 'primary', name: 'Asok' } // ~16 m off the east edge
const southLane = { coords: [[100.559, 13.73995], [100.561, 13.73995]], cls: 'service' } // ~5.5 m off the south edge

test('a wide road beats a nearer service lane', () => {
  expect(frontageRoad(ring, [southLane, east])).toEqual({ edge: 1, width: 30, name: 'Asok' })
})

test('falls back to the lane when it is the only road touching', () => {
  expect(frontageRoad(ring, [southLane])).toEqual({ edge: 0, width: 6, name: null })
})

test('returns null when no road is within reach or classes are unknown', () => {
  const narrowFar = { coords: [[100.5605, 13.739], [100.5605, 13.741]], cls: 'service' } // ~11 m off: beyond 3 + 6
  expect(frontageRoad(ring, [narrowFar])).toBeNull()
  expect(frontageRoad(ring, [{ coords: [[100.5605, 13.739], [100.5605, 13.741]], cls: 'path' }])).toBeNull()
})

// A 30 m arterial one shophouse row behind the plot (kerb 12 m off) must not beat the lane it fronts.
test('a wide road one shophouse row away does not beat the lane the plot fronts', () => {
  const lane = { coords: [[100.559, 13.739964], [100.561, 13.739964]], cls: 'service' } // centreline 4 m off the south edge
  const arterial = { coords: [[100.559, 13.740644], [100.561, 13.740644]], cls: 'primary', name: 'Sukhumvit' } // kerb 12 m off the north edge
  expect(frontageRoad(ring, [lane, arterial])).toEqual({ edge: 0, width: 6, name: null })
})

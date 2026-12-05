import { expect, test } from 'vitest'
import { facingBearing } from './camera'

// A small square in Asok, counter-clockwise from the south-west corner.
const sq = [[100.56, 13.737], [100.561, 13.737], [100.561, 13.738], [100.56, 13.738], [100.56, 13.737]]
const norm = (b: number) => ((b % 360) + 360) % 360

test('camera looks from the road edge into the plot', () => {
  expect(norm(facingBearing(sq, 0))).toBeCloseTo(0) // road on the south side: look north
  expect(norm(facingBearing(sq, 1))).toBeCloseTo(270) // road on the east side: look west
  expect(norm(facingBearing(sq, 2))).toBeCloseTo(180)
  expect(norm(facingBearing(sq, 3))).toBeCloseTo(90)
})

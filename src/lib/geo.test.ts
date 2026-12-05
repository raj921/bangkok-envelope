import { expect, test } from 'vitest'
import { centroid, inRing } from './geo'

const L = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10], [0, 0]]

test('inRing handles concave rings and points outside the notch', () => {
  expect(inRing([2, 8], L)).toBe(true)
  expect(inRing([8, 2], L)).toBe(true)
  expect(inRing([8, 8], L)).toBe(false)
  expect(inRing([-1, 5], L)).toBe(false)
})

test('centroid ignores the repeated closing point', () => {
  expect(centroid([[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]])).toEqual([1, 1])
})

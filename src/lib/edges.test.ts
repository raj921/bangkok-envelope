import { expect, test } from 'vitest'
import { nearestEdge } from './edges'

const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]

test('picks the edge closest to the point, including the closing edge', () => {
  expect(nearestEdge(square, [5, -2])).toEqual({ index: 0, dist: 2 })
  expect(nearestEdge(square, [12, 5])).toEqual({ index: 1, dist: 2 })
  expect(nearestEdge(square, [-3, 5])).toEqual({ index: 3, dist: 3 })
})

test('measures to the segment end, not the infinite line', () => {
  expect(nearestEdge(square, [13, -4]).dist).toBe(5)
})

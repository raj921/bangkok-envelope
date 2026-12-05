import { expect, test } from 'vitest'
import { followEdge, nearestEdge } from './edges'

const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]

test('picks the edge closest to the point, including the closing edge', () => {
  expect(nearestEdge(square, [5, -2])).toEqual({ index: 0, dist: 2 })
  expect(nearestEdge(square, [12, 5])).toEqual({ index: 1, dist: 2 })
  expect(nearestEdge(square, [-3, 5])).toEqual({ index: 3, dist: 3 })
})

test('measures to the segment end, not the infinite line', () => {
  expect(nearestEdge(square, [13, -4]).dist).toBe(5)
})

test('follows the road edge when a corner is added or removed elsewhere', () => {
  const extra: [number, number][] = [[0, 0], [10, 0], [10, 10], [5, 12], [0, 10], [0, 0]] // corner added on the top edge
  expect(followEdge(square, extra, 2)).toBe(2) // right edge keeps its number
  expect(followEdge(square, extra, 3)).toBe(4) // left edge moves from 3 to 4
  expect(followEdge(extra, square, 4)).toBe(3) // and back when the corner is removed
})

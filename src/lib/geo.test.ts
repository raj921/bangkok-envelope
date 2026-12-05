import { expect, test } from 'vitest'
import { centroid, edgeLabels, inRing } from './geo'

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

test('edgeLabels gives one length per edge and marks the road edge', () => {
  // 1e-4° of latitude ≈ 11.06 m
  const sq = [[100.56, 13.74], [100.5601, 13.74], [100.5601, 13.7401], [100.56, 13.7401], [100.56, 13.74]]
  const labels = edgeLabels(sq, 2)
  expect(labels).toHaveLength(4)
  expect(labels[1].properties.text).toBe('11.1 m')
  expect(labels[2].properties).toEqual({ text: '10.8 m · road', road: true })
})

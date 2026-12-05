import { EndType, inflatePathsD, JoinType, type PathsD } from 'clipper2-ts'
import { pointIn } from './frame'

export type Rect = { x0: number; y0: number; x1: number; y1: number }

// Largest axis-aligned rectangle inside `paths` (width ≤ maxW, depth ≤ maxH), or null.
// Grid search: a cell counts only if its centre is inside the polygon eroded by more than the
// half-diagonal, so every chosen cell, and the rectangle made of them, lies inside the polygon.
// shortcut: resolution is span/200 (≥ 0.25 m), so the answer can be up to one cell short per side.
export function largestRect(paths: PathsD, maxW = Infinity, maxH = Infinity): Rect | null {
  const pts = paths.flat()
  if (pts.length < 3) return null
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const left = Math.min(...xs)
  const bottom = Math.min(...ys)
  const s = Math.max(0.25, Math.max(Math.max(...xs) - left, Math.max(...ys) - bottom) / 200)
  const safe = inflatePathsD(paths, -0.75 * s, JoinType.Round, EndType.Polygon, 2, 3, 0.05)
  if (!safe.length) return null
  const nx = Math.floor((Math.max(...xs) - left) / s)
  const ny = Math.floor((Math.max(...ys) - bottom) / s)
  const maxWc = Math.floor(maxW / s)
  const maxHc = Math.floor(maxH / s)
  const h = new Array<number>(nx).fill(0) // free cells stacked below the current row, per column
  let best: Rect | null = null
  let bestArea = 0
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++)
      h[i] = pointIn({ x: left + (i + 0.5) * s, y: bottom + (j + 0.5) * s }, safe) ? h[i] + 1 : 0
    const r = bestOnRow(h, maxWc, maxHc, bestArea)
    if (!r) continue
    bestArea = r.area
    const y1 = bottom + (j + 1) * s
    best = { x0: left + r.i0 * s, x1: left + (r.i1 + 1) * s, y0: y1 - r.minH * s, y1 }
  }
  return best
}

// Largest rectangle (in cells) standing on this row of the column-height histogram, if it is at least
// `atLeast`. Ties win, so later rows and columns (farther from the road) are preferred.
function bestOnRow(h: number[], maxWc: number, maxHc: number, atLeast: number) {
  let best: { area: number; i0: number; i1: number; minH: number } | null = null
  for (let i0 = 0; i0 < h.length; i0++) {
    let minH = Infinity
    for (let i1 = i0; i1 < h.length && i1 - i0 < maxWc; i1++) {
      minH = Math.min(minH, h[i1], maxHc)
      if (minH === 0) break
      const area = (i1 - i0 + 1) * minH
      if (area >= (best?.area ?? atLeast)) best = { area, i0, i1, minH }
    }
  }
  return best
}

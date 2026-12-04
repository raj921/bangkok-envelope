type Pt = [number, number]

const distToSegment = ([px, py]: Pt, [ax, ay]: Pt, [bx, by]: Pt) => {
  const dx = bx - ax
  const dy = by - ay
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

// Edge i runs from ring[i] to ring[i + 1]; the ring is closed (last point repeats the first).
export function nearestEdge(ring: Pt[], p: Pt) {
  let best = { index: -1, dist: Infinity }
  for (let i = 0; i < ring.length - 1; i++) {
    const dist = distToSegment(p, ring[i], ring[i + 1])
    if (dist < best.dist) best = { index: i, dist }
  }
  return best
}

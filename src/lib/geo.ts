type Pt = number[]

/** Even-odd ray cast; ring may be open or closed. */
export function inRing([x, y]: Pt, ring: Pt[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export const centroid = (ring: Pt[]): Pt => {
  const pts = ring.length > 1 && ring[0][0] === ring.at(-1)![0] && ring[0][1] === ring.at(-1)![1] ? ring.slice(0, -1) : ring
  return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]
}

// Local equirectangular metres; good to a few cm over one plot.
const metres = (a: Pt, b: Pt) => {
  const k = Math.cos((a[1] * Math.PI) / 180)
  return Math.hypot((b[0] - a[0]) * 111_320 * k, (b[1] - a[1]) * 110_574)
}

/** One label point per edge of a closed ring: its midpoint and length, the road edge marked. */
export function edgeLabels(ring: Pt[], roadEdge: number | null) {
  return ring.slice(0, -1).map((a, i) => {
    const b = ring[i + 1]
    const text = `${metres(a, b).toFixed(1)} m${i === roadEdge ? ' · road' : ''}`
    return { type: 'Feature' as const, properties: { text, road: i === roadEdge }, geometry: { type: 'Point' as const, coordinates: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] } }
  })
}

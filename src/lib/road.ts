type Pt = number[]
export type Road = { coords: Pt[]; cls: string; name?: string }

// shortcut: typical Bangkok right-of-way by OSM class, not surveyed; the user overrides it, upgrade with BMA road data.
export const WIDTH_BY_CLASS: Record<string, number> = {
  motorway: 40, trunk: 40, primary: 30, secondary: 20, tertiary: 16, minor: 10, service: 6,
}
const KERB_GAP_M = 15 // a road counts as frontage if its centreline is within half its width plus this of a plot edge

const segDist = ([px, py]: Pt, [ax, ay]: Pt, [bx, by]: Pt) => {
  const dx = bx - ax, dy = by - ay
  const l2 = dx * dx + dy * dy
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

/** The widest mapped road touching the plot, and the plot edge nearest it (lng/lat in, metres compared). Null if none. */
export function frontageRoad(ring: Pt[], roads: Road[]) {
  const [lng0, lat0] = ring[0]
  const k = Math.cos((lat0 * Math.PI) / 180)
  const m = ([lng, lat]: Pt): Pt => [(lng - lng0) * 111_320 * k, (lat - lat0) * 110_574]
  let best: { edge: number; road: Road; dist: number } | null = null
  for (let i = 0; i < ring.length - 1; i++) {
    const a = m(ring[i]), b = m(ring[i + 1])
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    for (const road of roads) {
      if (!(road.cls in WIDTH_BY_CLASS)) continue
      const pts = road.coords.map(m)
      for (let j = 0; j < pts.length - 1; j++) {
        const dist = segDist(mid, pts[j], pts[j + 1])
        const w = WIDTH_BY_CLASS[road.cls]
        if (dist > w / 2 + KERB_GAP_M) continue
        // Developers build off the widest frontage (wider road = taller limit), so width wins; distance breaks ties.
        const bw = best ? WIDTH_BY_CLASS[best.road.cls] : -1
        if (!best || w > bw || (w === bw && dist < best.dist)) best = { edge: i, road, dist }
      }
    }
  }
  return best && { edge: best.edge, width: WIDTH_BY_CLASS[best.road.cls], name: best.road.name || null }
}

// Rule numbers as pure functions. W = road right-of-way width (m), h = slab top height (m).

// Low-rise road side: 6 m from the road centreline when W < 10 (MR55 cl.41, BMA 2544 cl.50).
export const lowRoadSetback = (W: number) => (W < 10 ? Math.max(0, 6 - W / 2) : W <= 20 ? W / 10 : 2)

// Low-rise other edges: openings h≤9 → 2 else 3 (MR55 cl.50, BMA cl.54); all-round h≤15 → 1 else 2 (BMA cl.55).
export const lowOtherSetback = (h: number) => Math.max(h <= 9 ? 2 : 3, h <= 15 ? 1 : 2)

// High-rise: 6 m from every boundary including the road, at all levels (MR33 cl.4).
export const HIGH_SETBACK = 6

// Height plane: height ≤ 2 × (distance to road edge + W), so distance ≥ h/2 − W (MR55 cl.44).
// Default interpretation: the road edge is an infinite straight line through the chosen plot edge.
export const heightPlaneSetback = (h: number, W: number) => Math.max(0, h / 2 - W)

export const FLOOR_M = 3
export const MAX_SLABS = 100

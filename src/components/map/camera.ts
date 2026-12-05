import type { Map as MapLibreMap, MapOptions, PaddingOptions } from 'maplibre-gl'
import type { Feature, Polygon } from 'geojson'

export type CameraPreset = 'overview' | 'street' | 'top' | 'section'

// ui-spec §1.4: start at Asok, keep the camera inside the Bangkok metro area.
export const CAMERA_LIMITS = {
  center: [100.5604, 13.7376],
  zoom: 15.5,
  pitch: 45,
  minZoom: 12,
  maxZoom: 19.5,
  maxPitch: 75,
  maxBounds: [[100.3, 13.48], [100.95, 14.05]],
} satisfies Partial<MapOptions>

/** Clears a 56px top bar, a 320px left panel and a 380px right panel, plus a 32px margin. */
export const PANEL_PADDING: PaddingOptions = { top: 88, left: 352, right: 412, bottom: 32 }

const deg = (r: number) => (r * 180) / Math.PI

/** Compass bearing of the view that looks from the road edge into the plot. */
export function facingBearing(ring: number[][], roadEdge: number): number {
  const [a, b] = [ring[roadEdge], ring[roadEdge + 1]]
  const k = Math.cos((a[1] * Math.PI) / 180) // lng degrees shrink with latitude
  const along = deg(Math.atan2((b[0] - a[0]) * k, b[1] - a[1]))
  const centroid = ring.slice(0, -1).reduce(([x, y], c) => [x + c[0] / (ring.length - 1), y + c[1] / (ring.length - 1)], [0, 0])
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const inward = deg(Math.atan2((centroid[0] - mid[0]) * k, centroid[1] - mid[1]))
  // Of the two normals to the road, take the one that points into the plot.
  const normal = along + 90
  const diff = ((inward - normal + 540) % 360) - 180
  return Math.abs(diff) < 90 ? normal : normal + 180
}

const PRESETS: Record<CameraPreset, (facing: number) => { pitch: number; bearing: number }> = {
  overview: (f) => ({ pitch: 55, bearing: f - 30 }),
  street: (f) => ({ pitch: 72, bearing: f }),
  top: () => ({ pitch: 0, bearing: 0 }),
  section: (f) => ({ pitch: 75, bearing: f + 90 }), // along the road, so the setback profile shows side-on
}

/** Frame the plot clear of the panels. Shrinks the padding on screens too narrow for it. */
export function flyToPlot(
  map: MapLibreMap,
  plot: Feature<Polygon>,
  roadEdge: number | null,
  preset: CameraPreset = 'overview',
  padding: PaddingOptions = PANEL_PADDING,
) {
  const ring = plot.geometry.coordinates[0]
  const lngs = ring.map((c) => c[0])
  const lats = ring.map((c) => c[1])
  const facing = roadEdge === null ? map.getBearing() + 30 : facingBearing(ring, roadEdge)
  const { clientWidth: w, clientHeight: h } = map.getCanvas()
  const { top = 0, bottom = 0, left = 0, right = 0 } = padding
  const fits = left + right < w - 120 && top + bottom < h - 120
  const { pitch, bearing } = PRESETS[preset](facing)
  const bounds: [[number, number], [number, number]] = [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]]
  const cam = map.cameraForBounds(bounds, { padding: fits ? padding : 48, bearing })
  if (!cam?.zoom) return
  map.easeTo({
    ...cam,
    // cameraForBounds ignores perspective, so the near side of a pitched plot spills out; back off by the tilt.
    // Then back off a little more so the envelope's height (often 2-4x the plot width) fits above the plot.
    zoom: cam.zoom - Math.log2(1 / Math.cos((pitch * Math.PI) / 180)) - 0.5,
    pitch,
    duration: 900,
    essential: false, // skipped under prefers-reduced-motion
  })
}

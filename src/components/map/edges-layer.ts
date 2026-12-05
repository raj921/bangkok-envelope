import { Camera, Color, Matrix4, Scene, Vector3, WebGLRenderer } from 'three'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { MercatorCoordinate, type CustomLayerInterface, type CustomRenderMethodInput, type Map as MapLibreMap } from 'maplibre-gl'
import type { FeatureCollection, Polygon } from 'geojson'

type Slabs = FeatureCollection<Polygon, { base_height: number; height: number }>

// shortcut: a sloped height plane moves the outline ~1.5 m per floor; real setback steps are wider. Tune if steps vanish.
const STEP_M = 2

type Ring = { xy: number[][]; z: number; matched?: Ring }
const same = (a: Ring, b: Ring) =>
  a.xy.length === b.xy.length && a.xy.every(([x, y], i) => Math.hypot(x - b.xy[i][0], y - b.xy[i][1]) < STEP_M)

/**
 * Segment endpoints in metres around `origin`. Horizontal rings only where the outline steps: a slab top that
 * (nearly) matches the next slab's bottom is skipped, else 100 floors become stripes. Corner edges then run from
 * a slab's bottom to the next slab's matching corner, so a sloped plane reads as one line, not a dashed staircase.
 */
export function slabEdges(data: Slabs, origin: MercatorCoordinate): number[] {
  const s = origin.meterInMercatorCoordinateUnits()
  const xy = ([lng, lat]: number[]) => {
    const m = MercatorCoordinate.fromLngLat([lng, lat])
    return [(m.x - origin.x) / s, (m.y - origin.y) / s]
  }
  const slabs: { bottom: Ring; top: Ring }[] = []
  const bottoms = new Map<number, Ring[]>()
  for (const { geometry, properties } of data.features) {
    for (const ring of geometry.coordinates) {
      const pts = ring.slice(0, -1).map(xy)
      const bottom = { xy: pts, z: properties.base_height }
      slabs.push({ bottom, top: { xy: pts, z: properties.height } })
      bottoms.set(bottom.z, [...(bottoms.get(bottom.z) ?? []), bottom])
    }
  }
  for (const { top } of slabs) {
    const above = bottoms.get(top.z)?.find((r) => !r.matched && same(r, top))
    if (above) [above.matched, top.matched] = [top, above]
  }
  const out: number[] = []
  for (const { bottom, top } of slabs) {
    const upper = top.matched?.xy ?? top.xy
    bottom.xy.forEach(([x, y], i) => out.push(x, y, bottom.z, upper[i][0], upper[i][1], top.z))
    for (const { xy: pts, z, matched } of [bottom, top]) {
      if (!matched) pts.forEach(([x, y], i) => out.push(x, y, z, ...pts[(i + 1) % pts.length], z))
    }
  }
  return out
}

/**
 * three.js custom layer that outlines the envelope slabs, so stacked translucent extrusions still read as steps.
 * Shares MapLibre's depth buffer (renderingMode 3d), so neighbours hide the edges correctly.
 */
export class EdgesLayer implements CustomLayerInterface {
  readonly id = 'envelope-edges'
  readonly type = 'custom'
  readonly renderingMode = '3d'
  private map?: MapLibreMap
  private renderer?: WebGLRenderer
  private scene = new Scene()
  private camera = new Camera()
  private model = new Matrix4()
  private material = new LineMaterial({
    linewidth: 1.5, transparent: true, opacity: 0.9,
    // The edges sit exactly on the extrusion faces; pull them forward so they don't z-fight.
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  })
  private lines = new LineSegments2(new LineSegmentsGeometry(), this.material)

  constructor() {
    this.lines.frustumCulled = false // our camera is a raw MapLibre matrix, three's culling can't reason about it
    this.scene.add(this.lines)
  }

  onAdd(map: MapLibreMap, gl: WebGL2RenderingContext) {
    this.map = map
    this.renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true })
    this.renderer.autoClear = false
  }

  onRemove() {
    this.lines.geometry.dispose()
    this.material.dispose()
    this.renderer?.dispose()
  }

  setData(data: Slabs) {
    this.lines.visible = data.features.length > 0
    if (this.lines.visible) {
      const [lng, lat] = data.features[0].geometry.coordinates[0][0]
      const origin = MercatorCoordinate.fromLngLat([lng, lat], 0)
      const s = origin.meterInMercatorCoordinateUnits()
      this.model.makeTranslation(origin.x, origin.y, origin.z).scale(new Vector3(s, s, s))
      this.lines.geometry.dispose()
      this.lines.geometry = new LineSegmentsGeometry().setPositions(slabEdges(data, origin))
    }
    this.map?.triggerRepaint()
  }

  setColor(color: string) {
    this.material.color = new Color(color)
    this.map?.triggerRepaint()
  }

  render(_gl: WebGL2RenderingContext, args: CustomRenderMethodInput) {
    if (!this.renderer || !this.map || !this.lines.visible) return
    const canvas = this.map.getCanvas()
    this.material.resolution.set(canvas.clientWidth, canvas.clientHeight) // linewidth in CSS pixels
    this.camera.projectionMatrix.fromArray(args.defaultProjectionData.mainMatrix).multiply(this.model)
    this.renderer.resetState()
    this.renderer.render(this.scene, this.camera)
  }
}

'use client'

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { FeatureCollection, Polygon } from 'geojson'
import type { TerraDraw } from 'terra-draw'
import { CAMERA_LIMITS, PANEL_PADDING, flyToPlot, type CameraPreset } from './map/camera'
import { mapHandle, type MapHandle } from './map/handle'
import { edgeLabels } from '@/lib/geo'
import { createDraw, currentPlot, type Plot } from './map/draw'
import type { EdgesLayer } from './map/edges-layer'
import { addOverlays } from './map/layers'
import { onEdgeClick } from './map/pick'
import { clearSite, prepareClearing } from './map/clearSite'
import { detectRoad, type AutoRoad } from './map/autoRoad'
import { PALETTE, applyBasemapTheme, type MapTheme } from './map/theme'
import MapSkeleton from './map/MapSkeleton'

import 'maplibre-gl/dist/maplibre-gl.css'

// Turbopack can't serve v6's module worker from node_modules; postinstall copies it to public/.
maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs')

type Slabs = FeatureCollection<Polygon>
export type { Plot, CameraPreset, MapTheme, AutoRoad, MapHandle }

const EMPTY: Slabs = { type: 'FeatureCollection', features: [] }

export default function BangkokMap({
  envelope = EMPTY,
  design,
  designs,
  plot = null,
  roadEdge = null,
  picking = false,
  drawing = false,
  theme = 'light',
  padding = PANEL_PADDING,
  onPlotChange,
  onRoadEdgePick,
  onAutoRoad,
  onCornerRefused,
  ref,
}: {
  envelope?: Slabs
  /** @deprecated use `designs` */
  design?: Slabs
  /** Massing floors; each feature carries color, base_height, height (inside=false floors come in red). */
  designs?: Slabs
  plot?: Plot | null
  roadEdge?: number | null
  picking?: boolean
  /** Polygon drawing is on; otherwise the map pans (and an existing plot can be edited). */
  drawing?: boolean
  theme?: MapTheme
  /** Screen space the plot must stay clear of when the camera frames it. */
  padding?: maplibregl.PaddingOptions
  onPlotChange?: (plot: Plot | null) => void
  onRoadEdgePick?: (index: number) => void
  /** Called after a plot is drawn with the guessed frontage road, or null if none is near. */
  onAutoRoad?: (road: AutoRoad | null) => void
  /** While drawing: true when the last click was skipped because the outline would cross itself. */
  onCornerRefused?: (refused: boolean) => void
  ref?: Ref<MapHandle | null>
}) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map>()
  const [draw, setDraw] = useState<TerraDraw>()
  const [edges, setEdges] = useState<EdgesLayer>()

  // Map handlers are bound once on load, so they read the latest props through this ref.
  const latest = useRef({ picking, drawing, theme, padding, roadEdge, plot, onPlotChange, onRoadEdgePick, onAutoRoad, onCornerRefused })
  useEffect(() => {
    latest.current = { picking, drawing, theme, padding, roadEdge, plot, onPlotChange, onRoadEdgePick, onAutoRoad, onCornerRefused }
  })

  useEffect(() => {
    const m = new maplibregl.Map({
      container: container.current!,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      ...CAMERA_LIMITS,
      pixelRatio: Math.min(window.devicePixelRatio, 2),
      attributionControl: { compact: true }, // the full credit opens from the (i) button, clear of the camera bar
    })
    m.getCanvas().setAttribute('aria-label', 'Map: drag to move, scroll to zoom') // the section around it names the whole stage
    let draw: TerraDraw | undefined

    m.on('load', () => {
      const e = addOverlays(m)
      applyBasemapTheme(m, latest.current.theme)
      prepareClearing(m)
      m.on('idle', () => clearSite(m, latest.current.plot))

      // Guess the road before the camera moves (it reads what is on screen); the road-edge effect then frames from the road.
      const d = createDraw(m, (p) => {
        latest.current.onPlotChange?.(p)
        const road = detectRoad(m, p)
        latest.current.onAutoRoad?.(road)
        if (!road) flyToPlot(m, p, null, 'overview', latest.current.padding)
      }, (ok) => latest.current.onCornerRefused?.(!ok))
      // While drawing, the old plot is still in the snapshot; the finish handler above reports the new one.
      // Read the prop, not getMode(): leaving select mode deselects (a change) before the mode switches.
      d.on('change', () => latest.current.drawing || latest.current.onPlotChange?.(currentPlot(d) ?? null))

      onEdgeClick(m, d, () => latest.current.picking, (i) => latest.current.onRoadEdgePick?.(i))

      // Dev and e2e only: lets tests and the console read map and drawing state.
      if (process.env.NODE_ENV !== 'production') Object.assign(window, { __map: m, __draw: d })
      draw = d
      setDraw(d)
      setEdges(e)
      setMap(m)
    })

    return () => {
      draw?.stop()
      m.remove()
    }
  }, [])

  useImperativeHandle<MapHandle | null, MapHandle | null>(ref, () => (map && draw ? mapHandle(map, draw, () => latest.current) : null), [map, draw])

  // Re-paint in place: setStyle would drop our sources and the Terra Draw plot.
  useEffect(() => {
    if (!map || !edges) return
    applyBasemapTheme(map, theme)
    edges.setColor(PALETTE[theme].env)
  }, [map, edges, theme])

  useEffect(() => {
    map?.getSource<maplibregl.GeoJSONSource>('envelope')?.setData(envelope)
    edges?.setData(envelope as Parameters<EdgesLayer['setData']>[0])
  }, [map, edges, envelope])

  const massing = designs ?? design ?? EMPTY
  useEffect(() => {
    map?.getSource<maplibregl.GeoJSONSource>('design')?.setData(massing)
  }, [map, massing])

  // Freeze the plot while picking, otherwise the click would also drag or add a corner.
  useEffect(() => {
    if (!draw || !map) return
    const mode = picking ? 'static' : drawing ? 'polygon' : currentPlot(draw) ? 'select' : 'static'
    if (draw.getMode() !== mode) draw.setMode(mode) // setMode restarts even the same mode, which drops the selection
    map.getCanvas().style.cursor = picking || drawing ? 'crosshair' : ''
  }, [draw, map, picking, drawing])

  // The parent clearing `plot` ("New plot") wipes the drawing; the mode effect above decides what comes next.
  useEffect(() => {
    if (draw && plot === null && currentPlot(draw)) draw.clear()
  }, [draw, plot])

  // Once the road side is known, look in from the road: it is the one side with no buildings in the way.
  useEffect(() => {
    const p = draw && currentPlot(draw)
    if (map && p && roadEdge !== null) flyToPlot(map, p, roadEdge, 'overview', latest.current.padding)
  }, [map, draw, roadEdge])

  useEffect(() => {
    const ring = plot?.geometry.coordinates[0]
    const coordinates = ring && roadEdge !== null ? ring.slice(roadEdge, roadEdge + 2) : []
    map?.getSource<maplibregl.GeoJSONSource>('road-edge')?.setData({ type: 'LineString', coordinates })
    map?.getSource<maplibregl.GeoJSONSource>('plot-labels')?.setData({ type: 'FeatureCollection', features: ring ? edgeLabels(ring, roadEdge) : [] })
  }, [map, plot, roadEdge])

  return <div ref={container} className="h-full w-full">{!map && <MapSkeleton />}</div>
}

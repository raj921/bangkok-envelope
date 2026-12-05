'use client'

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { FeatureCollection, Polygon } from 'geojson'
import type { TerraDraw } from 'terra-draw'
import { CAMERA_LIMITS, PANEL_PADDING, flyToPlot, type CameraPreset } from './map/camera'
import { createDraw, currentPlot, type Plot } from './map/draw'
import { EdgesLayer } from './map/edges-layer'
import { onEdgeClick } from './map/pick'
import { clearSite, prepareClearing } from './map/clearSite'
import { PALETTE, applyBasemapTheme, type MapTheme } from './map/theme'

import 'maplibre-gl/dist/maplibre-gl.css'

// Turbopack can't serve v6's module worker from node_modules; postinstall copies it to public/.
maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs')

type Slabs = FeatureCollection<Polygon>
export type { Plot, CameraPreset, MapTheme }
export type MapHandle = { preset: (name: CameraPreset) => void; loadPlot: (plot: Plot) => void }

const EMPTY: Slabs = { type: 'FeatureCollection', features: [] }

export default function BangkokMap({
  envelope = EMPTY,
  design,
  designs,
  plot = null,
  roadEdge = null,
  picking = false,
  theme = 'light',
  padding = PANEL_PADDING,
  onPlotChange,
  onRoadEdgePick,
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
  theme?: MapTheme
  /** Screen space the plot must stay clear of when the camera frames it. */
  padding?: maplibregl.PaddingOptions
  onPlotChange?: (plot: Plot | null) => void
  onRoadEdgePick?: (index: number) => void
  ref?: Ref<MapHandle>
}) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map>()
  const [draw, setDraw] = useState<TerraDraw>()
  const [edges, setEdges] = useState<EdgesLayer>()

  // Map handlers are bound once on load, so they read the latest props through this ref.
  const latest = useRef({ picking, theme, padding, roadEdge, plot, onPlotChange, onRoadEdgePick })
  useEffect(() => {
    latest.current = { picking, theme, padding, roadEdge, plot, onPlotChange, onRoadEdgePick }
  })

  useEffect(() => {
    const m = new maplibregl.Map({
      container: container.current!,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      ...CAMERA_LIMITS,
      pixelRatio: Math.min(window.devicePixelRatio, 2),
    })
    m.getCanvas().setAttribute('aria-label', '3D map of plot and allowed building envelope')
    let draw: TerraDraw | undefined

    m.on('load', () => {
      m.addSource('envelope', { type: 'geojson', data: EMPTY })
      m.addSource('design', { type: 'geojson', data: EMPTY })
      // Envelope is see-through "allowed space" (colour and opacity come from the theme); the design sits solid inside.
      m.addLayer({ id: 'design', type: 'fill-extrusion', source: 'design', paint: {
        'fill-extrusion-color': ['get', 'color'],
        'fill-extrusion-base': ['get', 'base_height'],
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-opacity': 1,
      } })
      // Solid massing first; the see-through envelope then composites over it with depth.
      m.addLayer({ id: 'envelope', type: 'fill-extrusion', source: 'envelope', paint: {
        'fill-extrusion-base': ['get', 'base_height'],
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-vertical-gradient': false,
      } })
      const e = new EdgesLayer()
      m.addLayer(e)
      m.addSource('road-edge', { type: 'geojson', data: { type: 'LineString', coordinates: [] } })
      m.addLayer({
        id: 'road-edge',
        type: 'line',
        source: 'road-edge',
        layout: { 'line-cap': 'round' },
        paint: { 'line-color': '#f97316', 'line-width': 6 },
      })
      applyBasemapTheme(m, latest.current.theme)
      prepareClearing(m)
      m.on('idle', () => clearSite(m, latest.current.plot))

      const d = createDraw(m, (p) => flyToPlot(m, p, null, 'overview', latest.current.padding))
      d.on('change', () => latest.current.onPlotChange?.(currentPlot(d) ?? null))

      onEdgeClick(m, d, () => latest.current.picking, (i) => latest.current.onRoadEdgePick?.(i))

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

  useImperativeHandle(ref, () => ({
    preset: (name) => {
      const p = draw && currentPlot(draw)
      if (map && p) flyToPlot(map, p, latest.current.roadEdge, name, latest.current.padding)
    },
    // Put a ready-made plot (sample or pasted) into Terra Draw as if the user had drawn it.
    loadPlot: (p) => {
      if (!map || !draw) return
      draw.clear()
      const [id] = draw.addFeatures([{ ...p, properties: { mode: 'polygon' } }]).map((r) => r.id)
      draw.setMode('select')
      if (id !== undefined) draw.selectFeature(id)
      latest.current.onPlotChange?.(currentPlot(draw) ?? null)
      flyToPlot(map, p, null, 'overview', latest.current.padding)
    },
  }), [map, draw])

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
    draw.setMode(picking ? 'static' : currentPlot(draw) ? 'select' : 'polygon')
    map.getCanvas().style.cursor = picking ? 'crosshair' : ''
  }, [draw, map, picking])

  // The parent clearing `plot` ("New plot") wipes the drawing and starts a fresh one.
  useEffect(() => {
    if (draw && plot === null && currentPlot(draw)) {
      draw.clear()
      draw.setMode('polygon')
    }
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
  }, [map, plot, roadEdge])

  return <div ref={container} className="h-full w-full" />
}

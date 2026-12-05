'use client'

import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { Feature, FeatureCollection, Polygon } from 'geojson'
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode, ValidateNotSelfIntersecting } from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'
import { nearestEdge } from '@/lib/edges'

import 'maplibre-gl/dist/maplibre-gl.css'

// Turbopack can't serve v6's module worker from node_modules; postinstall copies it to public/.
maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs')


type Slabs = FeatureCollection<Polygon>
export type Plot = Feature<Polygon>

const EMPTY: Slabs = { type: 'FeatureCollection', features: [] }

const slabPaint = (opacity: number): maplibregl.FillExtrusionLayerSpecification['paint'] => ({
  'fill-extrusion-color': ['get', 'color'],
  'fill-extrusion-base': ['get', 'base_height'],
  'fill-extrusion-height': ['get', 'height'],
  'fill-extrusion-opacity': opacity,
})


const currentPlot = (draw: TerraDraw) =>
  draw.getSnapshot().find((f) => f.properties.mode === 'polygon' && !f.properties.currentlyDrawing) as
    | Plot
    | undefined

export default function BangkokMap({
  envelope = EMPTY,
  design = EMPTY,
  plot = null,
  roadEdge = null,
  picking = false,
  onPlotChange,
  onRoadEdgePick,
}: {
  envelope?: Slabs
  design?: Slabs
  plot?: Plot | null
  roadEdge?: number | null
  picking?: boolean
  onPlotChange?: (plot: Plot | null) => void
  onRoadEdgePick?: (index: number) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map>()
  const [draw, setDraw] = useState<TerraDraw>()

  // Map handlers are bound once on load, so they read the latest props through this ref.
  const latest = useRef({ picking, onPlotChange, onRoadEdgePick })
  useEffect(() => {
    latest.current = { picking, onPlotChange, onRoadEdgePick }
  })

  useEffect(() => {
    const m = new maplibregl.Map({
      container: container.current!,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [100.561, 13.737],
      zoom: 16,
      pitch: 60,
      bearing: -20,
    })
    let draw: TerraDraw | undefined

    m.on('load', () => {
      m.addSource('envelope', { type: 'geojson', data: EMPTY })
      m.addSource('design', { type: 'geojson', data: EMPTY })
      // Envelope is the see-through "allowed space"; the design sits solid inside it.
      m.addLayer({ id: 'envelope', type: 'fill-extrusion', source: 'envelope', paint: slabPaint(0.35) })
      m.addLayer({ id: 'design', type: 'fill-extrusion', source: 'design', paint: slabPaint(0.95) })
      m.addSource('road-edge', { type: 'geojson', data: { type: 'LineString', coordinates: [] } })
      m.addLayer({
        id: 'road-edge',
        type: 'line',
        source: 'road-edge',
        layout: { 'line-cap': 'round' },
        paint: { 'line-color': '#f97316', 'line-width': 6 },
      })

      const d = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({ map: m }),
        modes: [
          new TerraDrawPolygonMode({ validation: (f) => ValidateNotSelfIntersecting(f) }),
          new TerraDrawSelectMode({
            flags: {
              polygon: {
                feature: {
                  draggable: true,
                  coordinates: { draggable: true, midpoints: true, deletable: true },
                },
              },
            },
          }),
        ],
      })
      d.start()
      d.setMode('polygon')

      // One plot at a time: a newly finished polygon replaces the old one, then becomes editable.
      d.on('finish', (id) => {
        const old = d.getSnapshot().filter((f) => f.properties.mode === 'polygon' && f.id !== id)
        d.removeFeatures(old.map((f) => f.id!))
        d.setMode('select')
        d.selectFeature(id)
      })
      d.on('change', () => latest.current.onPlotChange?.(currentPlot(d) ?? null))

      // Picking works in screen pixels so "close enough" feels the same at every zoom.
      m.on('click', (e) => {
        const plot = currentPlot(d)
        if (!latest.current.picking || !plot) return
        const ring = plot.geometry.coordinates[0].map((c) => {
          const p = m.project(c as [number, number])
          return [p.x, p.y] as [number, number]
        })
        const { index, dist } = nearestEdge(ring, [e.point.x, e.point.y])
        if (dist <= 20) latest.current.onRoadEdgePick?.(index)
      })

      draw = d
      setDraw(d)
      setMap(m)
    })

    return () => {
      draw?.stop()
      m.remove()
    }
  }, [])

  useEffect(() => {
    map?.getSource<maplibregl.GeoJSONSource>('envelope')?.setData(envelope)
    map?.getSource<maplibregl.GeoJSONSource>('design')?.setData(design)
  }, [map, envelope, design])

  // Freeze the plot while picking, otherwise the click would also drag or add a corner.
  useEffect(() => {
    if (!draw || !map) return
    draw.setMode(picking ? 'static' : currentPlot(draw) ? 'select' : 'polygon')
    map.getCanvas().style.cursor = picking ? 'crosshair' : ''
  }, [draw, map, picking])

  useEffect(() => {
    const ring = plot?.geometry.coordinates[0]
    const coordinates = ring && roadEdge !== null ? ring.slice(roadEdge, roadEdge + 2) : []
    map?.getSource<maplibregl.GeoJSONSource>('road-edge')?.setData({ type: 'LineString', coordinates })
  }, [map, plot, roadEdge])

  return <div ref={container} className="h-full w-full" />
}

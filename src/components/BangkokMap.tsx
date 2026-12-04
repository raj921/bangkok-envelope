'use client'

import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { Feature, FeatureCollection, Polygon } from 'geojson'
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode, ValidateNotSelfIntersecting } from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'

import 'maplibre-gl/dist/maplibre-gl.css'

// Each feature is one slab: properties.color, properties.base_height and properties.height (metres).
type Slabs = FeatureCollection<Polygon>
export type Plot = Feature<Polygon>

const EMPTY: Slabs = { type: 'FeatureCollection', features: [] }

const slabPaint = (opacity: number): maplibregl.FillExtrusionLayerSpecification['paint'] => ({
  'fill-extrusion-color': ['get', 'color'],
  'fill-extrusion-base': ['get', 'base_height'],
  'fill-extrusion-height': ['get', 'height'],
  'fill-extrusion-opacity': opacity,
})

// The finished plot polygon, ignoring the half-drawn one and the select-mode handles.
const currentPlot = (draw: TerraDraw) =>
  draw.getSnapshot().find((f) => f.properties.mode === 'polygon' && !f.properties.currentlyDrawing) as
    | Plot
    | undefined

export default function BangkokMap({
  envelope = EMPTY,
  design = EMPTY,
  onPlotChange,
}: {
  envelope?: Slabs
  design?: Slabs
  onPlotChange?: (plot: Plot | null) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map>()

  // Kept in a ref so the map effect doesn't re-run when the parent passes a new callback.
  const onPlotChangeRef = useRef(onPlotChange)
  useEffect(() => {
    onPlotChangeRef.current = onPlotChange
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
      d.on('change', () => onPlotChangeRef.current?.(currentPlot(d) ?? null))

      draw = d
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

  return <div ref={container} className="h-full w-full" />
}

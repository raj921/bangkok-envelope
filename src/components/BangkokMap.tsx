'use client'

import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { FeatureCollection, Polygon } from 'geojson'
import 'maplibre-gl/dist/maplibre-gl.css'

// Each feature is one slab: properties.color, properties.base_height and properties.height (metres).
type Slabs = FeatureCollection<Polygon>

const EMPTY: Slabs = { type: 'FeatureCollection', features: [] }

const slabPaint = (opacity: number): maplibregl.FillExtrusionLayerSpecification['paint'] => ({
  'fill-extrusion-color': ['get', 'color'],
  'fill-extrusion-base': ['get', 'base_height'],
  'fill-extrusion-height': ['get', 'height'],
  'fill-extrusion-opacity': opacity,
})

export default function BangkokMap({ envelope = EMPTY, design = EMPTY }: { envelope?: Slabs; design?: Slabs }) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map>()

  useEffect(() => {
    const m = new maplibregl.Map({
      container: container.current!,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [100.561, 13.737],
      zoom: 16,
      pitch: 60,
      bearing: -20,
    })

    m.on('load', () => {
      m.addSource('envelope', { type: 'geojson', data: EMPTY })
      m.addSource('design', { type: 'geojson', data: EMPTY })
      // Envelope is the see-through "allowed space"; the design sits solid inside it.
      m.addLayer({ id: 'envelope', type: 'fill-extrusion', source: 'envelope', paint: slabPaint(0.35) })
      m.addLayer({ id: 'design', type: 'fill-extrusion', source: 'design', paint: slabPaint(0.95) })
      setMap(m)
    })

    return () => m.remove()
  }, [])

  useEffect(() => {
    map?.getSource<maplibregl.GeoJSONSource>('envelope')?.setData(envelope)
    map?.getSource<maplibregl.GeoJSONSource>('design')?.setData(design)
  }, [map, envelope, design])

  return <div ref={container} className="h-full w-full" />
}

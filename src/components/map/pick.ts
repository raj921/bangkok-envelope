import type { Map as MapLibreMap } from 'maplibre-gl'
import type { TerraDraw } from 'terra-draw'
import { nearestEdge } from '@/lib/edges'
import { currentPlot } from './draw'

/** Road-edge picking in screen pixels, so "close enough" (20 px) feels the same at every zoom. */
export function onEdgeClick(map: MapLibreMap, draw: TerraDraw, active: () => boolean, pick: (index: number) => void) {
  map.on('click', (ev) => {
    const plot = currentPlot(draw)
    if (!active() || !plot) return
    const ring = plot.geometry.coordinates[0].map((c) => {
      const p = map.project(c as [number, number])
      return [p.x, p.y] as [number, number]
    })
    const { index, dist } = nearestEdge(ring, [ev.point.x, ev.point.y])
    if (dist <= 20) pick(index)
  })
}

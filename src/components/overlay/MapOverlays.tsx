'use client'

import type { RefObject } from 'react'
import type { MapHandle } from '@/components/BangkokMap'
import CameraBar from './CameraBar'
import DrawBar from './DrawBar'
import Legend from './Legend'
import PlaceSearch from './PlaceSearch'

const row = 'pointer-events-none absolute inset-x-3 flex flex-wrap justify-between gap-2 [&>*]:pointer-events-auto'

/** Controls floating on the map: search and drawing on top; legend and camera views at the bottom once a plot exists. */
export default function MapOverlays(props: {
  map: RefObject<MapHandle | null>
  drawing: boolean
  hasPlot: boolean
  onDraw: () => void
  onCancel: () => void
  onSearch: () => void
}) {
  const map = () => props.map.current
  return (
    <>
      <div className={`${row} top-3 items-start`}>
        <PlaceSearch
          onPick={(c) => {
            props.onSearch()
            map()?.flyTo(c)
          }}
        />
        <DrawBar
          drawing={props.drawing}
          hasPlot={props.hasPlot}
          onDraw={props.onDraw}
          onUndo={() => map()?.undo()}
          onFinish={() => map()?.finish()}
          onCancel={props.onCancel}
        />
      </div>
      {props.hasPlot && !props.drawing && (
        <div className={`${row} bottom-8 items-end`}>
          <Legend className="flex max-w-[440px] flex-wrap gap-x-3 gap-y-1 border border-line bg-panel px-2.5 py-1.5" />
          <CameraBar onPreset={(p) => map()?.preset(p)} />
        </div>
      )}
    </>
  )
}

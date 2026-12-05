'use client'

import type { RefObject } from 'react'
import type { MapHandle } from '@/components/BangkokMap'
import CameraBar from './CameraBar'
import DrawBar from './DrawBar'
import Legend from './Legend'
import PlaceSearch from './PlaceSearch'

const row = 'pointer-events-none absolute inset-x-4 flex flex-wrap justify-between gap-2 [&>*]:pointer-events-auto'

/** Controls floating on the map: search and drawing on top; legend and camera views at the bottom once a plot exists. */
export default function MapOverlays(props: {
  map: RefObject<MapHandle | null>
  drawing: boolean
  refused: boolean
  hasPlot: boolean
  /** The coach card is open and already offers Draw plot as the one primary action. */
  coach: boolean
  onDraw: () => void
  onCancel: () => void
  onSearch: () => void
}) {
  const map = () => props.map.current
  return (
    <>
      <div className={`${row} top-4 items-start`}>
        <PlaceSearch
          onPick={(c) => {
            props.onSearch()
            map()?.flyTo(c)
          }}
        />
        {!props.coach && (
          <DrawBar
            drawing={props.drawing}
            refused={props.refused}
            hasPlot={props.hasPlot}
            onDraw={props.onDraw}
            onUndo={() => map()?.undo()}
            onFinish={() => map()?.finish()}
            onCancel={props.onCancel}
          />
        )}
      </div>
      {props.hasPlot && !props.drawing && (
        <div className={`${row} bottom-8 items-end`}>
          <Legend className="flex max-w-[440px] flex-wrap gap-x-4 gap-y-1 border border-line bg-panel px-2 py-2" />
          <CameraBar onPreset={(p) => map()?.preset(p)} />
        </div>
      )}
    </>
  )
}

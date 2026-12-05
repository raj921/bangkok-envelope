'use client'

import { useState } from 'react'
import type { CameraPreset } from '@/components/BangkokMap'
import Segmented from '@/components/shell/Segmented'
import { useT } from '@/i18n'

const PRESETS: CameraPreset[] = ['overview', 'street', 'top', 'section']

/** Bottom-of-map camera views (spec §1.4): one click to a useful angle instead of fiddly right-drags. */
export default function CameraBar({ onPreset }: { onPreset: (p: CameraPreset) => void }) {
  const { t } = useT()
  const [view, setView] = useState<CameraPreset>('overview')
  return (
    <Segmented<CameraPreset>
      label={t.viewsLabel}
      value={view}
      onChange={(v) => {
        setView(v)
        onPreset(v)
      }}
      className="w-auto border border-line bg-panel *:flex-auto" // size each view to its label; equal shares clip "Overview"
      items={PRESETS.map((p) => ({ value: p, label: t.views[p] }))}
    />
  )
}

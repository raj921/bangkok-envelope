'use client'

import { useT } from '@/i18n'

/** Shown until MapLibre has loaded: grey city blocks where the map will be, not a spinner on a blank page. */
export default function MapSkeleton() {
  const { t } = useT()
  return (
    <div role="status" className="absolute inset-0 grid place-items-center overflow-hidden bg-sunken">
      <div aria-hidden className="absolute inset-0 grid animate-pulse grid-cols-6 grid-rows-4 gap-2 p-2">
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className="bg-line" />
        ))}
      </div>
      <span className="relative border border-line bg-panel px-2 py-1 text-caption text-fg-2">{t.mapLoading}</span>
    </div>
  )
}

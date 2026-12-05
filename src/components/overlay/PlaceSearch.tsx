'use client'

import { useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useT } from '@/i18n'

type Place = { label: string; center: [number, number] }
type PhotonProps = { name?: string; housenumber?: string; street?: string; district?: string; city?: string }

const BBOX = '100.3,13.48,100.95,14.05' // CAMERA_LIMITS.maxBounds: only places the map can show

// Photon (komoot) is the free OSM geocoder that allows search-as-you-type; Nominatim's policy forbids it.
async function searchPlaces(q: string, signal: AbortSignal): Promise<Place[]> {
  const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&bbox=${BBOX}&limit=5`, { signal })
  if (!res.ok) throw new Error(`photon ${res.status}`)
  const { features } = (await res.json()) as { features: { geometry: { coordinates: [number, number] }; properties: PhotonProps }[] }
  return features.map(({ geometry, properties: p }) => ({
    center: geometry.coordinates,
    label: [p.name, p.street && [p.housenumber, p.street].filter(Boolean).join(' '), p.district ?? p.city].filter(Boolean).join(', '),
  }))
}

/** Address / place search that flies the map there. Results only from the Bangkok box. */
export default function PlaceSearch({ onPick }: { onPick: (center: [number, number]) => void }) {
  const { t } = useT()
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Place[] | 'error' | null>(null)
  const [active, setActive] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const ctrl = useRef<AbortController>(undefined)

  const onChange = (v: string) => {
    setQ(v)
    clearTimeout(timer.current)
    ctrl.current?.abort()
    if (v.trim().length < 3) return setResults(null)
    timer.current = setTimeout(() => {
      const c = (ctrl.current = new AbortController())
      searchPlaces(v, c.signal).then(
        (r) => (setResults(r), setActive(0)),
        (e: Error) => e.name !== 'AbortError' && setResults('error'),
      )
    }, 300)
  }
  const pick = (p: Place) => {
    onPick(p.center)
    setQ(p.label)
    setResults(null)
  }
  const list = Array.isArray(results) ? results : []

  return (
    <div className="relative w-[min(320px,100%)]">
      <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-fg-3" strokeWidth={1.75} aria-hidden />
      <input
        type="search"
        role="combobox"
        aria-label={t.search}
        aria-expanded={results !== null}
        aria-controls="place-results"
        aria-activedescendant={list.length ? `place-${active}` : undefined}
        placeholder={t.search}
        value={q}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % Math.max(list.length, 1))
          } else if (e.key === 'Enter' && list[active]) pick(list[active])
          else if (e.key === 'Escape') setResults(null)
        }}
        className="h-9 w-full border border-line bg-panel pr-2 pl-8 text-body-sm outline-none placeholder:text-fg-3 focus-visible:border-marigold"
      />
      {results !== null && (
        <ul id="place-results" role="listbox" className="absolute inset-x-0 top-10 z-10 grid border border-line bg-panel py-1 text-body-sm">
          {results === 'error' || !results.length ? (
            <li className="px-3 py-2 text-fg-3">{results === 'error' ? t.searchFail : t.searchNone}</li>
          ) : (
            results.map((p, i) => (
              <li
                key={i}
                id={`place-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(e) => (e.preventDefault(), pick(p))}
                onPointerEnter={() => setActive(i)}
                className={cn('cursor-pointer truncate px-3 py-2', i === active && 'bg-accent-wash')}
              >
                {p.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

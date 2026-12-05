'use client'

import { cn } from '@/lib/utils'
import { useT } from '@/i18n'

// Swatches use the CSS twins of the map colours (map/theme.ts PALETTE; kept equal by src/app/tokens.test.ts).
const SWATCH = {
  env: 'border border-env bg-env/25',
  a: 'bg-design-a',
  b: 'bg-design-b',
  bad: 'bg-fail',
  road: 'h-1 bg-road',
} as const

/** What each colour on the map means. Used on the map and in the help dialog. */
export default function Legend({ className }: { className?: string }) {
  const { t } = useT()
  return (
    <ul className={cn('grid gap-2 text-caption text-fg-2', className)}>
      {(Object.keys(SWATCH) as (keyof typeof SWATCH)[]).map((k) => (
        <li key={k} className="flex items-center gap-2">
          <span className="grid w-4 place-items-center" aria-hidden>
            <span className={cn('block h-3 w-4', SWATCH[k])} />
          </span>
          {t.legend[k]}
        </li>
      ))}
    </ul>
  )
}

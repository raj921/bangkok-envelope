'use client'

import { MapPin, PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'

/** First-run card over the map (spec §2.3). Not a modal: the map around it stays live. */
export default function CoachCard({ onSample }: { onSample?: () => void }) {
  const { t } = useT()
  return (
    <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-center">
      <div data-coach className="pointer-events-auto grid w-[360px] gap-3 border border-line bg-panel p-5">
        <div className="flex items-center gap-2 text-accent-fg">
          <PenLine className="size-[18px]" strokeWidth={1.75} aria-hidden />
          <h2 className="text-heading font-semibold text-fg-1">{t.coachTitle}</h2>
        </div>
        <p className="text-body-sm text-fg-2">{t.coachLine}</p>
        {/* Integrator: pass onSample to enable this. */}
        <Button onClick={onSample} disabled={!onSample} size="lg" className="justify-self-start px-3 dark:border-marigold">
          <MapPin strokeWidth={1.75} aria-hidden />
          {t.trySample}
        </Button>
      </div>
    </div>
  )
}

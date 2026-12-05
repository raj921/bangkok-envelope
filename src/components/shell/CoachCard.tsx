'use client'

import { CircleHelp, MapPin, PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'

const icon = { strokeWidth: 1.75, 'aria-hidden': true }

/** First-run card over the map (spec §2.3). Not a modal: the map around it stays live. */
export default function CoachCard(props: { onDraw: () => void; onSample: () => void; onHelp: () => void }) {
  const { t } = useT()
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center p-4">
      <div data-coach className="pointer-events-auto grid w-[min(380px,100%)] gap-3 border border-line bg-panel p-5">
        <h2 className="text-heading font-semibold text-fg-1">{t.coachTitle}</h2>
        <p className="text-body-sm text-fg-2">{t.coachLine}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={props.onDraw} size="lg" className="px-3 dark:border-marigold">
            <PenLine {...icon} />
            {t.drawPlot}
          </Button>
          <Button onClick={props.onSample} size="lg" variant="outline" className="bg-panel px-3 dark:bg-panel">
            <MapPin {...icon} />
            {t.trySample}
          </Button>
        </div>
        <Button onClick={props.onHelp} variant="link" className="justify-self-start px-0 text-fg-2">
          <CircleHelp {...icon} />
          {t.help}
        </Button>
      </div>
    </div>
  )
}

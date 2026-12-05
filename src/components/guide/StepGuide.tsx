'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useT } from '@/i18n'

/** The four steps from map to result, with the one the user is on highlighted. `current` is 0-based. */
export default function StepGuide({ current }: { current: number }) {
  const { t } = useT()
  return (
    <section aria-labelledby="steps-title" className="grid gap-3">
      <h2 id="steps-title" className="text-caption font-semibold text-fg-3">
        {t.stepsTitle}
      </h2>
      <ol className="grid gap-2.5">
        {t.steps.map((s, i) => {
          const done = i < current
          const now = i === current
          return (
            <li key={s.title} aria-current={now ? 'step' : undefined} className="grid grid-cols-[22px_1fr] gap-x-2.5">
              <span
                className={cn(
                  'grid size-[22px] place-items-center border text-caption font-semibold tabular-nums',
                  done && 'border-pass bg-pass-bg text-pass',
                  now && 'border-marigold bg-marigold text-fg-1',
                  !done && !now && 'border-line text-fg-3',
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={2.5} aria-label={t.stepDone} /> : i + 1}
              </span>
              <span className={cn('text-body-sm font-semibold', now ? 'text-fg-1' : 'text-fg-2')}>
                {s.title}
                {now && <span className="sr-only"> ({t.stepNow})</span>}
              </span>
              {/* Only the current step spells out what to do, so the list stays short. */}
              {now && <p className="col-start-2 text-caption text-fg-2">{s.line}</p>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

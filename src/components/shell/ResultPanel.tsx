'use client'

import type { ReactNode } from 'react'
import { MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import Segmented from './Segmented'
import StatusStrip from './StatusStrip'

export type Design = 'envelope' | 'a' | 'b'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-4 border-b border-line p-4">
    <h2 className="text-caption font-semibold text-fg-3">{title}</h2>
    {children}
  </section>
)

/**
 * RESULT column (spec §2.1, §2.5). Integrator: pass `design`/`onDesign` to enable A/B
 * (they stay disabled until `onDesign` is given) and the checklist rows as `children`.
 */
export default function ResultPanel(props: {
  env: Parameters<typeof StatusStrip>[0]['env'] | null
  shownDesign?: Parameters<typeof StatusStrip>[0]['design']
  design?: Design
  onDesign?: (design: Design) => void
  /** The empty state's one action. */
  onSample: () => void
  children?: ReactNode
}) {
  const { t } = useT()
  return (
    <aside className="min-h-0 overflow-y-auto border-l border-line bg-panel">
      <div className="border-b border-line p-4">
        <Segmented<Design>
          label={t.result}
          value={props.design ?? 'envelope'}
          onChange={props.onDesign}
          items={(['envelope', 'a', 'b'] as const).map((d) => ({
            value: d,
            label: t.designs[d],
            disabled: d !== 'envelope' && !props.onDesign,
          }))}
        />
      </div>
      {props.env ? (
        <>
          <Section title={t.result}>
            <StatusStrip env={props.env} design={props.shownDesign} />
          </Section>
          <Section title={t.checks}>{props.children ?? <p className="text-body text-fg-3">{t.checksEmpty}</p>}</Section>
        </>
      ) : (
        // Empty state: what goes here, and one way to start.
        <section className="grid justify-items-start gap-2 border-b border-line p-4">
          <h2 className="text-heading font-semibold">{t.emptyTitle}</h2>
          <p className="text-body text-fg-2">{t.emptyResult}</p>
          <Button variant="outline" size="lg" className="mt-2 px-4" onClick={props.onSample}>
            <MapPin strokeWidth={1.75} aria-hidden />
            {t.trySample}
          </Button>
        </section>
      )}
      <p className="p-4 text-caption text-fg-3">{t.disclaimer}</p>
    </aside>
  )
}

'use client'

import type { ReactNode } from 'react'
import { useT } from '@/i18n'
import Segmented from './Segmented'
import StatusStrip from './StatusStrip'

export type Design = 'envelope' | 'a' | 'b'

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid gap-3 border-b border-line p-4">
    <h2 className="text-caption font-semibold text-fg-3">{title}</h2>
    {children}
  </section>
)

/**
 * RESULT column (spec §2.1, §2.5). Integrator: pass `design`/`onDesign` to enable A/B
 * (they stay disabled until `onDesign` is given) and the checklist rows as `children`.
 */
export default function ResultPanel(props: {
  env: Parameters<typeof StatusStrip>[0]['env']
  shownDesign?: Parameters<typeof StatusStrip>[0]['design']
  design?: Design
  onDesign?: (design: Design) => void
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
      <Section title={t.result}>
        <StatusStrip env={props.env} design={props.shownDesign} />
      </Section>
      <Section title={t.checks}>{props.children ?? <p className="text-body-sm text-fg-3">{t.checksEmpty}</p>}</Section>
      <p className="p-4 text-caption text-fg-3">{t.disclaimer}</p>
    </aside>
  )
}

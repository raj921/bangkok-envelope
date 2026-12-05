'use client'

import type { Check } from '@/lib/designs/types'
import { Status } from '@/components/shell/StatusStrip'
import { useT } from '@/i18n'

/** Fails first; each row opens to a plain-language reason (details works on touch and keyboard). */
export default function Checklist({ checks }: { checks: Check[] }) {
  const { t, lang } = useT()
  const rows = [...checks].sort((a, b) => Number(a.pass) - Number(b.pass))
  return (
    <ul className="grid border-t border-line">
      {rows.map((c) => (
        <li key={c.id} className="border-b border-line">
          <details className="group">
            <summary className="grid cursor-pointer list-none grid-cols-[auto_1fr_auto] items-start gap-3 py-3">
              <Status ok={c.pass}>{c.pass ? t.pass : t.fail}</Status>
              <span className="grid gap-0.5">
                <span className="text-body-sm font-medium text-fg-1">{c.label[lang]}</span>
                <span className="font-mono text-caption text-fg-3">
                  {c.actual} <span aria-hidden>/</span> {t.required} {c.required}
                </span>
              </span>
              <span className="border border-line px-1.5 font-mono text-clause text-fg-2 group-open:border-line-strong">{c.clause}</span>
            </summary>
            <p className="pb-3 text-body-sm text-fg-2">{c.why[lang]}</p>
          </details>
        </li>
      ))}
    </ul>
  )
}

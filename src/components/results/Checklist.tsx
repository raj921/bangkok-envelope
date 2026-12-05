'use client'

import { ChevronDown } from 'lucide-react'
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
            <summary className="grid cursor-pointer list-none gap-2 py-4 hover:bg-sunken">
              <span className="flex items-center gap-4">
                <Status ok={c.pass}>{c.pass ? t.pass : t.fail}</Status>
                <span className="text-body font-medium text-fg-1">{c.label[lang]}</span>
                {/* The chevron says the row opens; it turns as it does (150 ms ease-out). */}
                <ChevronDown aria-hidden strokeWidth={1.75} className="ml-auto size-4 shrink-0 text-fg-3 transition-transform duration-150 ease-out group-open:rotate-180" />
              </span>
              <span className="grid gap-1 pl-1 text-caption text-fg-2">
                <span>{c.actual}</span>
                <span className="text-fg-3">
                  {t.required} {c.required}
                </span>
              </span>
            </summary>
            <div className="grid gap-2 pb-4 pl-1">
              <p className="text-body text-fg-2">{c.why[lang]}</p>
              <span className="justify-self-start border border-line px-2 font-mono text-caption text-fg-2">{c.clause}</span>
            </div>
          </details>
        </li>
      ))}
    </ul>
  )
}

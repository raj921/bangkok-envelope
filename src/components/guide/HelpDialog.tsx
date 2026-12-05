'use client'

import type { Ref } from 'react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'
import Legend from '@/components/overlay/Legend'

const List = ({ title, items }: { title: string; items: string[] }) => (
  <section className="grid content-start gap-2">
    <h3 className="text-body font-semibold">{title}</h3>
    <ul className="grid list-disc gap-1 pl-4 text-body text-fg-2">
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  </section>
)

/** "How to use": the steps, map controls, colours and limits. Native <dialog> gives focus trap, Esc and backdrop. */
export default function HelpDialog({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const { t } = useT()
  return (
    <dialog
      ref={ref}
      aria-labelledby="help-title"
      className="m-auto max-h-[90dvh] w-[min(720px,94vw)] overflow-y-auto border border-line bg-panel p-0 text-fg-1 backdrop:bg-black/45"
      // A click on the backdrop lands on the dialog element itself.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <form method="dialog" className="grid gap-6 p-6">
        <header className="grid gap-1">
          <h2 id="help-title" className="text-title font-semibold">{t.helpTitle}</h2>
          <p className="text-body text-fg-2">{t.helpIntro}</p>
        </header>
        <ol className="grid gap-4 sm:grid-cols-2">
          {t.steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[24px_1fr] gap-x-4 border border-line p-4">
              <span className="grid size-6 place-items-center border border-line-strong text-caption font-semibold text-fg-1">{i + 1}</span>
              <span className="text-body font-semibold">{s.title}</span>
              <p className="col-start-2 text-body text-fg-2">{s.line}</p>
            </li>
          ))}
        </ol>
        <div className="grid gap-6 sm:grid-cols-2">
          <List title={t.helpMove} items={t.moveTips} />
          <List title={t.helpEdit} items={t.editTips} />
          <section className="grid content-start gap-2">
            <h3 className="text-body font-semibold">{t.legendTitle}</h3>
            <Legend />
          </section>
          <List title={t.helpLimits} items={t.limitTips} />
        </div>
        <Button type="submit" size="lg" className="justify-self-end px-4" autoFocus>
          {t.gotIt}
        </Button>
      </form>
    </dialog>
  )
}

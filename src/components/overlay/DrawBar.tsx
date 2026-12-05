'use client'

import { Check, PenLine, Undo2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n'

const icon = { strokeWidth: 1.75, 'aria-hidden': true }

/** Top-of-map drawing controls: a Draw button, or while drawing the instruction plus Undo, Finish and Cancel. */
export default function DrawBar(props: {
  drawing: boolean
  /** The last corner was skipped because the outline would cross itself. */
  refused: boolean
  hasPlot: boolean
  onDraw: () => void
  onUndo: () => void
  onFinish: () => void
  onCancel: () => void
}) {
  const { t } = useT()
  if (!props.drawing)
    return (
      <Button size="lg" variant={props.hasPlot ? 'outline' : 'default'} onClick={props.onDraw} className="px-4">
        <PenLine {...icon} />
        {props.hasPlot ? t.drawNew : t.drawPlot}
      </Button>
    )
  return (
    <div role="toolbar" aria-label={t.drawing} className="grid gap-2 border border-line-strong bg-panel p-2">
      <p className="px-1 text-body font-semibold" aria-live="polite">
        {t.drawing}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={props.onUndo}>
          <Undo2 {...icon} />
          {t.undoCorner}
        </Button>
        <Button onClick={props.onFinish}>
          <Check {...icon} />
          {t.finish}
        </Button>
        <Button variant="ghost" onClick={props.onCancel}>
          <X {...icon} />
          {t.cancel}
        </Button>
      </div>
      {props.refused && (
        <p role="alert" className="bg-fail-bg px-2 py-1 text-caption text-fail">
          {t.cornerRefused}
        </p>
      )}
      <p className="px-1 text-caption text-fg-3 pointer-coarse:hidden">{t.drawKeys}</p>
    </div>
  )
}

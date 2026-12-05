'use client'

import { useState, type ReactNode } from 'react'
import { Briefcase, Building2, Route } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Segmented from '@/components/shell/Segmented'
import { useT } from '@/i18n'
import { ZONES, type BuildingType, type Zone } from '@/lib/rules'

const Field = ({ label, htmlFor, note, children }: { label: string; htmlFor?: string; note?: ReactNode; children: ReactNode }) => (
  <div className="grid gap-2">
    <label htmlFor={htmlFor} className="text-body-sm font-semibold">
      {label}
    </label>
    {children}
    {note && <div className="grid gap-1 text-caption text-fg-3">{note}</div>}
  </div>
)

const icon = { strokeWidth: 1.75, className: 'size-4', 'aria-hidden': true }
const WIDTHS = [6, 10, 16, 20, 30] // common Bangkok rights-of-way: soi, minor, collector, arterial

export default function InputsPanel(props: {
  zone: Zone
  onZone: (zone: Zone) => void
  buildingType: BuildingType
  onBuildingType: (type: BuildingType) => void
  roadWidth: number
  onRoadWidth: (metres: number) => void
  roadEdge: number | null
  roadName: string | null
  hasPlot: boolean
  picking: boolean
  onPick: () => void
  onNewPlot: () => void
  /** The step guide, shown above the inputs. */
  children?: ReactNode
}) {
  const { t } = useT()
  // The field keeps what is typed (even "" mid-edit); a new width from outside (auto road, preset) replaces it.
  const [text, setText] = useState(String(props.roadWidth))
  const [shown, setShown] = useState(props.roadWidth)
  if (props.roadWidth !== shown) {
    setShown(props.roadWidth)
    setText(String(props.roadWidth))
  }
  const z = ZONES[props.zone]

  return (
    <aside className="grid min-h-0 content-start gap-6 overflow-y-auto border-r border-line bg-panel p-4">
      {props.children}
      <h2 className="border-t border-line pt-4 text-caption font-semibold text-fg-3">{t.brief}</h2>

      <Field label={t.buildingType}>
        <Segmented<BuildingType>
          label={t.buildingType}
          value={props.buildingType}
          onChange={props.onBuildingType}
          items={[
            { value: 'condo', label: <><Building2 {...icon} />{t.types.condo}</> },
            { value: 'office', label: <><Briefcase {...icon} />{t.types.office}</> },
          ]}
        />
      </Field>

      <Field label={t.zone} note={<><p className="text-fg-2">{t.zoneHint(z.far, +(z.osr * 100).toFixed(1))}</p><p>{t.zoneNote}</p></>}>
        <Segmented<Zone>
          label={t.zone}
          value={props.zone}
          onChange={props.onZone}
          items={(Object.keys(ZONES) as Zone[]).map((z) => ({ value: z, label: z }))}
        />
      </Field>

      <Field
        label={t.roadWidth}
        htmlFor="road-width"
        note={<><p className="text-fg-2">{t.widthWhy}</p><p>{props.roadName !== null ? t.widthGuessed : t.roadWidthNote}</p></>}
      >
        <Input
          id="road-width"
          type="number"
          min={1}
          step={0.5}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (e.target.valueAsNumber > 0) props.onRoadWidth(e.target.valueAsNumber)
          }}
          className="h-9 bg-panel font-mono text-figure dark:bg-panel"
        />
        <div className="flex gap-1" role="group" aria-label={t.roadWidth}>
          {WIDTHS.map((w) => (
            <Button
              key={w}
              size="sm"
              variant="outline"
              aria-pressed={props.roadWidth === w}
              onClick={() => props.onRoadWidth(w)}
              className="flex-1 bg-panel font-mono aria-pressed:bg-accent-wash aria-pressed:text-accent-fg dark:bg-panel"
            >
              {w}
            </Button>
          ))}
        </div>
      </Field>

      <div className="grid gap-2">
        <Button
          size="lg"
          variant={props.picking ? 'default' : 'outline'}
          disabled={!props.hasPlot}
          onClick={props.onPick}
          className={props.picking ? 'dark:border-marigold' : 'bg-panel dark:bg-panel'}
        >
          <Route {...icon} />
          {!props.hasPlot ? t.drawFirst : props.picking ? t.clickRoadSide : props.roadEdge === null ? t.pickRoadEdge : props.roadName !== null ? t.roadFound(props.roadName) : t.roadEdgeN(props.roadEdge + 1)}
        </Button>
        {props.picking && <p className="text-caption text-fg-2">{t.changeRoad}</p>}
        <Button size="lg" variant="ghost" onClick={props.onNewPlot} disabled={!props.hasPlot}>
          {t.newPlot}
        </Button>
      </div>
    </aside>
  )
}

'use client'

import type { ReactNode } from 'react'
import { Briefcase, Building2, Route } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Segmented from '@/components/shell/Segmented'
import { useT } from '@/i18n'
import { ZONES, type BuildingType, type Zone } from '@/lib/rules'

const Field = ({ label, htmlFor, note, children }: { label: string; htmlFor?: string; note?: string; children: ReactNode }) => (
  <div className="grid gap-2">
    <label htmlFor={htmlFor} className="text-body-sm font-semibold">
      {label}
    </label>
    {children}
    {note && <p className="text-caption text-fg-3">{note}</p>}
  </div>
)

const icon = { strokeWidth: 1.75, className: 'size-4', 'aria-hidden': true }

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
}) {
  const { t } = useT()
  return (
    <aside className="grid min-h-0 content-start gap-6 overflow-y-auto border-r border-line bg-panel p-4">
      <h2 className="text-caption font-semibold text-fg-3">{t.brief}</h2>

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

      <Field label={t.zone} note={t.zoneNote}>
        <Segmented<Zone>
          label={t.zone}
          value={props.zone}
          onChange={props.onZone}
          items={(Object.keys(ZONES) as Zone[]).map((z) => ({ value: z, label: z }))}
        />
      </Field>

      <Field label={t.roadWidth} htmlFor="road-width" note={props.roadName !== null ? t.widthGuessed : t.roadWidthNote}>
        {/* Uncontrolled so the field can be cleared while typing; only valid widths reach state. */}
        <Input
          id="road-width"
          type="number"
          min={1}
          step={0.5}
          defaultValue={props.roadWidth}
          onChange={(e) => e.target.valueAsNumber > 0 && props.onRoadWidth(e.target.valueAsNumber)}
          className="h-9 bg-panel font-mono text-figure dark:bg-panel"
        />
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
        <Button size="lg" variant="ghost" onClick={props.onNewPlot}>
          {t.newPlot}
        </Button>
      </div>
    </aside>
  )
}

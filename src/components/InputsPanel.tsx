'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BUILDING_TYPES, ZONES, type BuildingType, type Zone } from '@/lib/rules'

const typeLabels = Object.fromEntries(Object.entries(BUILDING_TYPES).map(([k, v]) => [k, v.label]))

export default function InputsPanel(props: {
  zone: Zone
  onZone: (zone: Zone) => void
  buildingType: BuildingType
  onBuildingType: (type: BuildingType) => void
  roadWidth: number
  onRoadWidth: (metres: number) => void
  roadEdge: number | null
  hasPlot: boolean
  picking: boolean
  onPick: () => void
  onNewPlot: () => void
}) {
  return (
    <div className="absolute top-3 left-3 grid w-64 gap-4 rounded-xl bg-background/90 p-4 shadow-lg backdrop-blur">
      <div className="grid gap-1.5">
        <Label htmlFor="type">Building type</Label>
        <Select items={typeLabels} value={props.buildingType} onValueChange={(v) => v && props.onBuildingType(v)}>
          <SelectTrigger id="type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(BUILDING_TYPES).map(([key, { label }]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="zone">Zone</Label>
        <Select value={props.zone} onValueChange={(v) => v && props.onZone(v)}>
          <SelectTrigger id="zone" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(ZONES).map((z) => (
              <SelectItem key={z} value={z}>
                {z}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">Approximate. Verify on the BMA zoning map.</p>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="road-width">Road width (m)</Label>
        {/* Uncontrolled so the field can be cleared while typing; only valid widths reach state. */}
        <Input
          id="road-width"
          type="number"
          min={1}
          step={0.5}
          defaultValue={props.roadWidth}
          onChange={(e) => e.target.valueAsNumber > 0 && props.onRoadWidth(e.target.valueAsNumber)}
        />
        <p className="text-xs text-muted-foreground">Legal right-of-way. Verify by survey.</p>
      </div>

      <div className="grid gap-2">
        <Button variant={props.picking ? 'default' : 'outline'} disabled={!props.hasPlot} onClick={props.onPick}>
          {!props.hasPlot ? 'Draw a plot first' : props.picking ? 'Click the road side…' : props.roadEdge === null ? 'Pick road edge' : `Road edge: ${props.roadEdge + 1}`}
        </Button>
        <Button variant="ghost" onClick={props.onNewPlot}>
          New plot
        </Button>
      </div>
    </div>
  )
}

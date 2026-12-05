'use client'

import type { ReactNode } from 'react'
import { cn } from 'cn'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

/** Single-choice segmented control (spec §2.7): shadcn ToggleGroup, the pressed item in the accent wash. */
export default function Segmented<T extends string>(props: {
  label: string
  value: T
  onChange?: (value: T) => void
  items: { value: T; label: ReactNode; disabled?: boolean }[]
  className?: string
}) {
  return (
    <ToggleGroup
      aria-label={props.label}
      variant="outline"
      spacing={0}
      value={[props.value]}
      // Clicking the pressed item yields []: confirm the current choice (it pins an auto-picked tab).
      onValueChange={(v) => props.onChange?.((v[0] ?? props.value) as T)}
      className={cn('w-full', props.className)}
    >
      {props.items.map((item) => (
        <ToggleGroupItem
          key={item.value}
          value={item.value}
          disabled={item.disabled}
          className="h-9 flex-1 bg-panel text-body text-fg-2 hover:bg-sunken aria-pressed:bg-accent-wash aria-pressed:font-semibold aria-pressed:text-accent-fg"
        >
          {item.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

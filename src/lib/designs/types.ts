import type { PathsD } from 'clipper2-ts'

export type Bilingual = { en: string; th: string }

export type Check = {
  id: 'far' | 'envelope' | 'class' | 'openSpace' | 'permeable' | 'areaCap'
  label: Bilingual
  actual: string
  required: string
  pass: boolean
  clause: string
  why: Bilingual
}

export type Floor = { index: number; base: number; top: number; rings: number[][][][]; areaM2: number; inside: boolean }

export type Design = {
  id: 'A' | 'B'
  name: string
  branch: 'low' | 'high'
  floors: Floor[]
  gfaM2: number
  heightM: number
  footprintM2: number
  openSpaceM2: number
  /** Open land that can be planted: for a high-rise, outside its fire-road loop (MR33 cl.3). */
  plantableM2: number
  checks: Check[]
}

// One storey in local metres, before it is checked and projected.
export type FloorM = { index: number; base: number; top: number; parts: PathsD }

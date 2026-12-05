import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { PALETTE } from '../components/map/theme'

// The colour tokens in globals.css are the single source of truth; this reads them as the browser would.
const css = readFileSync(new URL('./globals.css', import.meta.url), 'utf8')
const block = (sel: string) => css.slice(css.indexOf(`${sel} {`), css.indexOf('}', css.indexOf(`${sel} {`)))
const vars = (sel: string) => Object.fromEntries([...block(sel).matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
const root = vars(':root')
const theme = { light: root, dark: { ...root, ...vars('.dark') } }
const hex = (t: Record<string, string>, name: string): string => {
  const v = t[name]
  return v.startsWith('var(') ? hex(t, v.slice(6, -1)) : v
}

// WCAG 2.x relative luminance and contrast ratio.
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const TEXT: [string, string][] = [
  ...['fg-1', 'fg-2', 'fg-3'].flatMap((fg) => ['page', 'panel', 'sunken'].map((bg) => [fg, bg] as [string, string])),
  ['accent-fg', 'accent-wash'], ['primary-foreground', 'primary'],
  ['pass', 'pass-bg'], ['tight', 'tight-bg'], ['fail', 'fail-bg'],
]
const MARKS = ['env', 'design-a', 'design-b', 'fail', 'road', 'line-strong'] // map swatches and input borders

describe.each(['light', 'dark'] as const)('%s theme', (name) => {
  const t = theme[name]
  test.each(TEXT)('text %s on %s passes WCAG AA (4.5:1)', (fg, bg) => {
    expect(ratio(hex(t, fg), hex(t, bg))).toBeGreaterThanOrEqual(4.5)
  })
  test.each(MARKS)('%s stands out from the panel (3:1, WCAG 1.4.11)', (mark) => {
    expect(ratio(hex(t, mark), hex(t, 'panel'))).toBeGreaterThanOrEqual(3)
  })
  test('map colours equal their CSS twins', () => {
    const p = PALETTE[name]
    const twin = { env: 'env', a: 'design-a', b: 'design-b', bad: 'fail', road: 'road' } as const
    for (const [k, v] of Object.entries(twin)) expect(p[k as keyof typeof twin].toLowerCase(), k).toBe(hex(t, v).toLowerCase())
  })
})

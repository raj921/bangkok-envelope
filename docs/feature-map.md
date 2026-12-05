# Feature map

One name per thing on screen, so "the box on the left" has one meaning in issues, tests and chat.
Paths are under `src/`. "Covered by" names the test that fails if the feature breaks.

## Screen regions (desktop ≥1024 px)

```
┌ Navbar ─────────────────────────────────────────────────────────────┐
├ Brief panel ─┬ Map stage ─────────────────────────────┬ Result panel ┤
│ Step guide   │ Place search            Draw bar       │ Design tabs  │
│ Brief inputs │        (Coach card on first visit)     │ Status strip │
│              │ Legend                  Camera bar     │ Checklist    │
│              │                                        │ Disclaimer   │
└──────────────┴────────────────────────────────────────┴──────────────┘
```
Below 1024 px the map stage comes first and the two panels stack under it.

| Region | File | What it does |
|---|---|---|
| Navbar | `components/shell/Navbar.tsx` | product name, live plot summary, How to use, TH/EN, light/dark |
| Brief panel | `components/InputsPanel.tsx` | step guide on top, then building type, zone, road width, road side, New plot |
| Map stage | `app/page.tsx` + `components/BangkokMap.tsx` | the 3D map and the overlays on it |
| Result panel | `components/shell/ResultPanel.tsx` | design tabs, status strip, checklist, disclaimer |
| Help dialog | `components/guide/HelpDialog.tsx` | steps, map controls, editing tips, legend, limits |

## Features

| Feature | Where | How it works | Covered by |
|---|---|---|---|
| Step guide | Brief panel top | 4 steps (find, draw, check road, read result); the current one is highlighted and explained | e2e |
| Coach card | Map stage, first visit | Draw plot, Try a sample plot, How to use; first map click dismisses it | e2e |
| How to use | Navbar, coach card | opens the help dialog (native `<dialog>`, Esc or backdrop closes) | e2e |
| Place search | Map stage, top left | Photon (komoot) geocoder limited to the Bangkok box; arrows + Enter pick; flies the map there | e2e |
| Draw bar | Map stage, top right | Draw plot / Draw a new plot; while drawing: Undo corner, Finish, Cancel, an alert when a corner is skipped for crossing the outline; keyboard hints hidden on touch screens; hidden while the coach card offers Draw plot (one primary per view) | e2e |
| Drawing | `components/map/draw.ts` | Terra Draw polygon; no self-crossing; Enter finishes, Esc clears, Ctrl/Cmd+Z undoes; map pans until Draw is pressed | `map/draw.test.ts`, e2e |
| Plot editing | map | drag a corner, drag an edge midpoint to add one; adding/removing corners keeps the road on the same side (`lib/edges.ts` `followEdge`) | `lib/edges.test.ts`, e2e |
| Road auto-detect | `components/map/autoRoad.ts`, `lib/road.ts` | widest mapped road touching the plot; width from its OSM class; label says "guessed" | `lib/road.test.ts` |
| Road side pick | Brief panel button, then click an edge | manual override of the road side | e2e |
| Road width | Brief panel | typed value or presets 6/10/16/20/30 m | e2e |
| Zone, building type | Brief panel | ย.8/ย.9/ย.10 with a one-line FAR and open-space summary; condo/office | `lib/envelope/*.test.ts` |
| Envelope | map (blue glass + edge lines), `lib/envelope` | setbacks, height plane, MR33 high-rise branch, stacked 3 m slabs | `lib/envelope/index.test.ts`, `property.test.ts` |
| Designs A and B | map (marigold / violet), `lib/designs` | A: podium + stepped tower; B: mid-rise block or courtyard; best passing one opens first | `lib/designs/index.test.ts` |
| Checklist | Result panel | six checks per design, fails first, clause and plain reason on open | `lib/designs/index.test.ts` |
| Status strip | Result panel | land, max floor area, this design's floor area, floors and height | e2e |
| Empty state | Result panel, no plot yet | what the panel will show, and one action: Try a sample plot | e2e |
| Map skeleton | Map stage, while MapLibre loads | grey city blocks, not a spinner (`map/MapSkeleton.tsx`) | visual |
| Edge lengths | map labels | metres per plot edge; the road edge is marked "· road" | `lib/geo.test.ts` |
| Legend | Map stage, bottom left | what each colour means | e2e |
| Camera bar | Map stage, bottom right | Overview, Street, Top, Side (section along the road) | `map/camera.test.ts`, e2e |
| See-through context | `components/map/theme.ts` | neighbour buildings at 0.7 opacity so the design always shows | visual |
| Site clearing | `components/map/clearSite.ts` | existing buildings on the plot are flattened | visual |
| Language | Navbar | every UI string in `i18n/dict.ts` + `i18n/guide.ts`; map labels stay Latin (MapLibre cannot shape Thai) | e2e |
| Theme | Navbar | light/dark tokens in `app/globals.css`, basemap recoloured in place | e2e |
| Sample plot | coach card | Ratchadaphisek Rd plot, 30 m road (assumed) | e2e |

## Guardrails

| What | Where | Fails when |
|---|---|---|
| Type scale, 8 px grid, one accent, motion | `eslint/design-scale.mjs` | a class uses another text size, an off-grid spacing step, marigold on a non-action, `transition-all` or a spinner |
| Contrast and colour twins | `src/app/tokens.test.ts` | a text token drops under 4.5:1, a mark under 3:1, or a map colour drifts from its CSS token |
| Design invariants | `lib/designs/property.test.ts` | any random plot gets a design over its cap, outside the envelope, or with NaN |
| Golden numbers | `lib/golden.test.ts` | the result for one of four reference plots changes |
| Guard clauses | eslint `max-depth` 3 | code nests deeper than three blocks |
| One primary, no clipped labels | `e2e/smoke.e2e.ts` | more than one filled button shows, or a button label is wider than its button |

## Dev hooks

In development builds the page exposes `window.__map` (MapLibre) and `window.__draw` (Terra Draw) for tests and the console. They are not set in production.

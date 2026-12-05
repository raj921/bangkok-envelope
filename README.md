# bangkok envelope

draw a plot in bangkok and see how big and how tall you can build on it, in 3D, among the real buildings around it.

**live:** https://bangkok-envelope-hazel.vercel.app

## what it does

- draw any plot shape on a 3D map of the real street. it guesses the road in front and its width, and you can change both.
- pick the zone (ย.8, ย.9, ย.10) and the building type (condo or office).
- see the allowed space as glass, two concept designs (A: a tower on a podium, B: a straight block), and a pass/fail checklist for each, with the clause behind every rule.
- change the plot, road, zone or type and everything updates at once, no reload. english and thai, light and dark.

## the rules

three layers apply at once and the strictest wins: the 2013 bangkok comprehensive plan (FAR and open space by zone), ministerial regulations 55 and 33 (setbacks, height plane, the high-rise rules), and the BMA building control ordinance 2544.

the envelope is built in metres as stacked slabs. for each height band every plot edge moves in by its setback, the height plane cuts in from the road, and the pieces are intersected. low-rise (under 23 m and 10,000 m²) and high-rise (MR33: road ≥ 10 m, frontage ≥ 12 m, 6 m ring) are computed separately, and the bigger one that passes wins.

where the law is unclear, the tool picks a default and says so: road width is "verify by survey", the zone is "approximate".

## run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run check      # types, lint, unit tests
npm run e2e        # playwright, starts the dev server
```

## where things live

- `src/lib/` holds the rules and geometry: plain typescript, no UI code (lint blocks it). `computeEnvelope` and `computeDesigns` are the entry points, and every number cites its clause.
- `src/components/` holds the map (maplibre, terra draw) and the panels.
- `src/i18n/` holds the english and thai strings.
- `e2e/` holds the browser tests.

## tests

- property tests on random plots: floors stay inside the envelope, floor area stays under the cap, no NaN.
- golden tests lock the numbers for 4 reference plots.
- a perf test fails if a full recompute takes over 300 ms (it's about 125 ms).
- 29 playwright tests click through the real app.
- lint enforces the type scale, spacing grid, accent colour and motion rules. a token test checks colour contrast in both themes.

## what's missing

- you pick the zone yourself. there's no lookup from location yet.
- road width is a guess from the road class. the legal figure needs a survey.
- not modelled: FAR bonuses, basement rules, corner and two-road height relief, airport height zones, the EIA trigger.
- the thai checklist detail lines are still english.

## stack

next.js, react, tailwind, maplibre gl with openfreemap tiles, terra draw, clipper2, vitest, fast-check, playwright. no API keys. hosted on vercel.

map data © openstreetmap contributors, tiles by openfreemap / openmaptiles.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## This repo

- `src/lib/`: pure rules and geometry (no React, map or three.js imports; lint enforces it). Every rule number cites its clause.
- `src/components/`: UI and map. Files stay under 150 lines (lint enforces it); split, don't grow.
- `npm run check` (types, lint, tests) must pass before a commit.
- Rule sources and interpretation calls: `../reports/Bangkok condo zoning rules fact check.md`.

## UI rules

Lint `house/design-scale` (`eslint/design-scale.mjs`) and `src/app/tokens.test.ts` enforce the first four. Check the rest when you review.

- **Type scale**: use four sizes on a 1.25 ratio: `text-caption` 12, `text-body` 15, `text-heading` 19, `text-title` 24.
- **8 px grid**: padding, margin, gap and insets use even steps, or `1` (4 px) for tight inner gaps.
- **One accent**: marigold marks actions only: the `Button` default variant, or `aria-pressed:`, `aria-selected:` or `focus-visible:` state. Use `fg-*` and `line` tokens for everything else.
- **Contrast**: text tokens must reach at least 4.5:1, and map swatches and borders at least 3:1, in both themes. Map colours (`map/theme.ts` `PALETTE`) must match their CSS twins in `globals.css`.
- **Visual hierarchy**: show one primary button per screen state. While the coach card is open, the Draw bar is hidden.
- **Whitespace**: space between sections is twice the space inside them (`p-4` sections, `gap-2` inside).
- **Empty state**: say what goes here and give one action, for example the Result panel's "Try a sample plot".
- **Skeleton, not spinner**: while something loads, show grey shapes of the real content (`map/MapSkeleton.tsx`).
- **Micro-interaction**: motion is limited to the button press and the checklist chevron, at 150 ms ease-out. Nothing else animates; `house/design-scale` rejects `transition`, `transition-all` and spinner animations.
- **Affordance**: anything clickable has a border or fill, and a hover or pressed state. Rows that open have a chevron.
- **Restraint**: no shadows (the tokens are zeroed), gradients, glows or decorative badges.
- **Optical alignment**: align icons and text by eye, not by their boxes.

## Code rules

- **Invariants**: write each invariant as a property test before you rely on it. `src/lib/designs/property.test.ts` holds these: floors inside the envelope, floor area at or under the cap, planted area at or under the open area, no NaN.
- **Property-based tests**: test geometry against random plots with fast-check, not hand-picked examples. The generator is `convexPlot` in `envelope/testPlot.ts`.
- **Golden test**: `src/lib/golden.test.ts` freezes the numbers for four reference plots. Update the snapshot (`npx vitest -u`) only when a rule change is meant to move them, and name that rule in the commit.
- **Guard clauses**: return or `continue` on the bad case first. Lint `max-depth` 3 blocks deeper nesting.
- **Deep modules**: `computeEnvelope` and `computeDesigns` are the entry points into the rules. Add behaviour inside them, not as small helpers the UI must chain.
- **Single source of truth**: colours live in `globals.css`, rules in `src/lib/rules`, strings in `src/i18n`. Each copy needs a test that keeps it equal to its source.
- **Seams**: the page reaches the map only through `MapHandle`. Photon is called from one `fetch` in `PlaceSearch.tsx`, so e2e tests can stub it with `page.route`.
- **Blast radius**: touch only the files the task needs. Fix a bug once, in the shared function.
- **Tracer bullet**: connect a new feature end to end first (input, then `src/lib`, then map and panel), then polish it.
- **Idempotent**: pressing Finish, Draw, a preset or Undo twice must be safe.
- **Not needed yet**: this app has no server, payments or retries, so idempotency keys, backoff with jitter and feature flags are skipped. Add them with the first server call or risky rollout that needs them.

import { expect, test as base, type Page } from '@playwright/test'

export type LngLat = [number, number]
type Ring = LngLat[]

// The sample plot's corners on Ratchadaphisek Rd (primary road along edge 0, so ~30 m is guessed).
export const RATCHADA: Ring = [[100.560512, 13.73449], [100.560736, 13.734864], [100.560401, 13.735056], [100.560177, 13.734682]]
export const RATCHADA_CENTRE: LngLat = [100.56045, 13.73477]

/** Every test fails if the page logs a console error or throws; `allow` lets a test drop errors it causes on purpose. */
export const test = base.extend<{ errors: { list: string[]; allow: (re: RegExp) => void } }>({
  errors: [
    async ({ page }, use) => {
      const list: string[] = []
      const allowed: RegExp[] = []
      page.on('console', (m) => m.type() === 'error' && list.push(`console.error: ${m.text()}`))
      page.on('pageerror', (e) => list.push(`pageerror: ${e.message}`))
      await use({ list, allow: (re) => allowed.push(re) })
      expect(list.filter((e) => !allowed.some((re) => re.test(e))), 'browser console errors').toEqual([])
    },
    { auto: true },
  ],
})
export { expect }

export async function open(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => {
    const w = window as unknown as { __map?: { loaded(): boolean }; __draw?: unknown }
    return !!w.__map?.loaded() && !!w.__draw
  })
}

/** Waits until the camera has stopped and the tiles in view are loaded (road guessing reads rendered tiles). */
export async function settle(page: Page) {
  await page.evaluate(async () => {
    const m = (window as unknown as { __map: { isMoving(): boolean; areTilesLoaded(): boolean } }).__map
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    for (let i = 0; i < 100; i++) {
      await wait(150)
      if (!m.isMoving() && m.areTilesLoaded()) {
        await wait(200)
        if (!m.isMoving()) return
      }
    }
  })
}

/** Stands in for the user dragging and zooming the map to their land. */
export async function goTo(page: Page, center: LngLat, zoom = 18.5) {
  await page.evaluate(([c, z]) => (window as unknown as { __map: { jumpTo(o: object): void } }).__map.jumpTo({ center: c, zoom: z, pitch: 0, bearing: 0 }), [center, zoom] as const)
  await settle(page)
}

/** Page pixel of a map coordinate. */
export async function px(page: Page, ll: LngLat) {
  return page.evaluate((ll) => {
    const m = (window as unknown as { __map: { project(c: LngLat): { x: number; y: number }; getCanvas(): HTMLCanvasElement } }).__map
    const p = m.project(ll)
    const r = m.getCanvas().getBoundingClientRect()
    return { x: r.left + p.x, y: r.top + p.y }
  }, ll)
}

/** A real click: Terra Draw needs pointer moves before the click to track the cursor. */
export async function clickAt(page: Page, ll: LngLat) {
  const { x, y } = await px(page, ll)
  await page.mouse.move(x - 12, y - 12)
  await page.mouse.move(x, y, { steps: 4 })
  await page.mouse.click(x, y)
}

export async function drag(page: Page, from: LngLat, to: LngLat) {
  const a = await px(page, from)
  const b = await px(page, to)
  await page.mouse.move(a.x, a.y, { steps: 3 })
  await page.mouse.down()
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 6 })
  await page.mouse.move(b.x, b.y, { steps: 6 })
  await page.mouse.up()
}

export async function clickCorners(page: Page, ring: Ring) {
  for (const c of ring) await clickAt(page, c)
}

/** The finished plot's ring in Terra Draw (closing corner included), or null. */
export async function plotRing(page: Page): Promise<Ring | null> {
  return page.evaluate(() => {
    type F = { geometry: { type: string; coordinates: LngLat[][] }; properties: { mode?: string; currentlyDrawing?: boolean } }
    const d = (window as unknown as { __draw: { getSnapshot(): F[] } }).__draw
    const polys = d.getSnapshot().filter((f) => f.properties.mode === 'polygon' && f.geometry.type === 'Polygon' && !f.properties.currentlyDrawing)
    return polys.length ? polys[0].geometry.coordinates[0] : null
  })
}

export async function polygonCount(page: Page) {
  return page.evaluate(() => {
    type F = { geometry: { type: string }; properties: { mode?: string } }
    const d = (window as unknown as { __draw: { getSnapshot(): F[] } }).__draw
    return d.getSnapshot().filter((f) => f.properties.mode === 'polygon' && f.geometry.type === 'Polygon').length
  })
}

/** GeoJSON of one of the app's map sources. */
export async function sourceData(page: Page, id: string): Promise<{ type: string; features?: { properties: Record<string, unknown> }[]; coordinates?: unknown[] }> {
  return page.evaluate((id) => {
    const m = (window as unknown as { __map: { getSource(id: string): { getData(): Promise<unknown> } } }).__map
    return m.getSource(id).getData()
  }, id) as never
}

export async function camera(page: Page) {
  return page.evaluate(() => {
    const m = (window as unknown as { __map: { getPitch(): number; getBearing(): number; getZoom(): number; getCenter(): { lng: number; lat: number } } }).__map
    const c = m.getCenter()
    return { pitch: m.getPitch(), bearing: m.getBearing(), zoom: m.getZoom(), lng: c.lng, lat: c.lat }
  })
}

/** Index (0-based) of the step the step guide marks as current. */
export async function currentStep(page: Page) {
  const items = page.getByRole('region', { name: 'How it works' }).getByRole('listitem')
  await expect(items).toHaveCount(4)
  return items.evaluateAll((lis) => lis.findIndex((li) => li.getAttribute('aria-current') === 'step'))
}

export const drawBarButton = (page: Page) => page.getByRole('button', { name: /^(Draw plot|Draw a new plot)$/ }).first()
export const toolbar = (page: Page) => page.getByRole('toolbar', { name: 'Click each corner of your land' })
export const roadButton = (page: Page) => page.getByRole('complementary').first().getByRole('button', { name: /^(Draw a plot first|Pick road edge|Click the road side…|Road: .* · change|Road edge: \d+)$/ })
export const roadWidth = (page: Page) => page.locator('#road-width')

/** Draw bar → corners → Finish, then wait for the result and the camera. */
export async function drawPlot(page: Page, ring: Ring = RATCHADA, finish: 'button' | 'enter' | 'first' = 'button') {
  await drawBarButton(page).click()
  await expect(toolbar(page)).toBeVisible()
  await clickCorners(page, ring)
  if (finish === 'button') await toolbar(page).getByRole('button', { name: 'Finish' }).click()
  else if (finish === 'enter') await page.keyboard.press('Enter')
  else await clickAt(page, ring[0])
  await expect(toolbar(page)).toBeHidden()
  await settle(page)
}

export async function loadSample(page: Page) {
  await page.getByRole('button', { name: 'Try a sample plot' }).first().click()
  await expect(page.getByText(/^(Feasible|Not feasible)$/)).toBeVisible()
  await settle(page)
}

/** The value shown in a status-strip tile, by its label. */
export const tile = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('xpath=following-sibling::span[1]')

/** One checklist row by its label. */
export const checkRow = (page: Page, label: string) => page.getByRole('listitem').filter({ has: page.getByText(label, { exact: true }) })

export const designTab = (page: Page, name: 'Envelope' | 'A · Tower' | 'B · Courtyard') => page.getByRole('group', { name: 'Result' }).getByRole('button', { name })

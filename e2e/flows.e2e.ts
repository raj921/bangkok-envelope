import type { Page } from '@playwright/test'
import {
  RATCHADA, RATCHADA_CENTRE, camera, checkRow, clickAt, clickCorners, currentStep, designTab, drag, drawBarButton, drawPlot, expect,
  goTo, loadSample, open, plotRing, polygonCount, px, roadButton, roadWidth, settle, sourceData, test, tile, toolbar, type LngLat,
} from './helpers'

const mid = (a: number[], b: number[]): LngLat => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const ROAD_GUESSED = /^Road: .+ · change$/
// The same shape, moved ~50 m up Ratchadaphisek Rd (still beside the primary road).
const RATCHADA_NORTH = RATCHADA.map(([x, y]) => [+(x + 0.0002).toFixed(6), +(y + 0.0004).toFixed(6)] as LngLat)
// A fifth corner just outside the south-west edge: keeps the outline simple, so Terra Draw accepts the click.
const EXTRA: LngLat = [100.560292, 13.734494]

async function ready(page: Page) {
  await open(page)
  await goTo(page, RATCHADA_CENTRE)
}

test.describe('first visit', () => {
  test('coach card, step 1 current, road button disabled', async ({ page }) => {
    await open(page)
    const coach = page.locator('[data-coach]')
    await expect(coach).toBeVisible()
    await expect(coach.getByRole('heading', { name: 'Check what you can build' })).toBeVisible()
    await expect(coach.getByRole('button', { name: 'Draw plot' })).toBeVisible()
    await expect(coach.getByRole('button', { name: 'Try a sample plot' })).toBeVisible()
    expect(await currentStep(page)).toBe(0)
    await expect(roadButton(page)).toHaveText('Draw a plot first')
    await expect(roadButton(page)).toBeDisabled()
    await expect(page.getByRole('button', { name: 'New plot', exact: true })).toBeDisabled()
    const result = page.getByRole('complementary').last()
    await expect(result.getByRole('heading', { name: 'No plot yet' })).toBeVisible() // empty state: what goes here...
    await expect(result.getByRole('button', { name: 'Try a sample plot' })).toBeVisible() // ...and one action
    await expect(page.getByRole('group', { name: 'Camera view' })).toHaveCount(0)
  })

  test('the first click on the map dismisses the coach card', async ({ page }) => {
    await open(page)
    await page.mouse.click(700, 150)
    await expect(page.locator('[data-coach]')).toHaveCount(0)
    expect(await polygonCount(page)).toBe(0) // the map only pans until Draw is pressed
  })
})

test.describe('drawing a plot', () => {
  test('mouse corners + Finish button: road guessed, results, edge labels', async ({ page }) => {
    await ready(page)
    await drawPlot(page, RATCHADA, 'button')
    const ring = await plotRing(page)
    expect(ring).toHaveLength(5)
    expect(await currentStep(page)).toBe(3)
    await expect(roadButton(page)).toHaveText(ROAD_GUESSED)
    await expect(roadWidth(page)).toHaveValue('30') // primary road class
    await expect(page.getByText('Guessed from the road type. Check the real width.')).toBeVisible()
    await expect(page.getByText(/^(Feasible|Not feasible)$/)).toBeVisible()
    expect(await page.locator('details > summary').count()).toBeGreaterThanOrEqual(6)
    const labels = await sourceData(page, 'plot-labels')
    expect(labels.features).toHaveLength(4)
    expect(labels.features!.filter((f) => f.properties.road)).toHaveLength(1)
    expect((await sourceData(page, 'road-edge')).coordinates).toHaveLength(2)
    await expect(page.getByRole('banner')).toContainText(/Plot [\d,]+ m² · ย\.9 · Condominium/)
  })

  test('Undo corner button removes the last corner', async ({ page }) => {
    await ready(page)
    await drawBarButton(page).click()
    await clickCorners(page, [...RATCHADA, EXTRA])
    await toolbar(page).getByRole('button', { name: 'Undo corner' }).click()
    await toolbar(page).getByRole('button', { name: 'Finish' }).click()
    await expect(toolbar(page)).toBeHidden()
    expect(await plotRing(page)).toHaveLength(5) // 4 corners kept + closing corner
  })

  test('Ctrl/Cmd+Z removes the last corner', async ({ page }) => {
    await ready(page)
    await drawBarButton(page).click()
    await clickCorners(page, [...RATCHADA, EXTRA])
    await page.keyboard.press('ControlOrMeta+z')
    await toolbar(page).getByRole('button', { name: 'Finish' }).click()
    await expect(toolbar(page)).toBeHidden()
    expect(await plotRing(page)).toHaveLength(5)
  })

  test('Cancel leaves drawing with no plot', async ({ page }) => {
    await ready(page)
    await drawBarButton(page).click()
    await clickCorners(page, RATCHADA.slice(0, 3))
    await toolbar(page).getByRole('button', { name: 'Cancel' }).click()
    await expect(toolbar(page)).toBeHidden()
    await expect(drawBarButton(page)).toHaveText('Draw plot')
    expect(await polygonCount(page)).toBe(0)
    expect(await currentStep(page)).toBe(0)
    await expect(roadButton(page)).toBeDisabled()
  })

  test('Esc clears the corners but keeps drawing', async ({ page }) => {
    await ready(page)
    await drawBarButton(page).click()
    await clickCorners(page, RATCHADA.slice(0, 3))
    await page.keyboard.press('Escape')
    await expect(toolbar(page)).toBeVisible()
    expect(await polygonCount(page)).toBe(0)
    await clickCorners(page, RATCHADA)
    await toolbar(page).getByRole('button', { name: 'Finish' }).click()
    await expect(toolbar(page)).toBeHidden()
    expect(await plotRing(page)).toHaveLength(5)
  })

  test('clicking the first corner again finishes', async ({ page }) => {
    await ready(page)
    await drawPlot(page, RATCHADA, 'first')
    expect(await plotRing(page)).toHaveLength(5)
    await expect(roadButton(page)).toHaveText(ROAD_GUESSED)
    expect(await currentStep(page)).toBe(3)
  })

  test('Enter finishes', async ({ page }) => {
    await ready(page)
    await drawPlot(page, RATCHADA, 'enter')
    expect(await plotRing(page)).toHaveLength(5)
    await expect(roadButton(page)).toHaveText(ROAD_GUESSED)
  })

  test('a corner that would cross the outline is skipped, and the user is told', async ({ page }) => {
    await ready(page)
    await drawBarButton(page).click()
    await clickCorners(page, [RATCHADA[0], RATCHADA[2], RATCHADA[1]])
    await expect(toolbar(page).getByRole('alert')).toHaveCount(0)
    await clickCorners(page, [RATCHADA[3]]) // closes a bow-tie
    await expect(toolbar(page).getByRole('alert')).toContainText('cross itself')
    await toolbar(page).getByRole('button', { name: 'Finish' }).click()
    const ring = await plotRing(page)
    expect(ring?.map(String) ?? []).not.toContain(String(RATCHADA[3])) // at most the valid triangle survives
  })
})

test.describe('road side and width', () => {
  test('manual road side pick by clicking a plot edge', async ({ page }) => {
    await ready(page)
    await drawPlot(page)
    await roadButton(page).click()
    await expect(roadButton(page)).toHaveText('Click the road side…')
    await expect(page.getByText('Click the plot edge that touches the road.')).toBeVisible()
    const ring = (await plotRing(page))!
    await clickAt(page, mid(ring[2], ring[3]))
    await expect(roadButton(page)).toHaveText('Road edge: 3')
    expect(await plotRing(page)).toEqual(ring) // picking must not move or add a corner
    const labels = await sourceData(page, 'plot-labels')
    expect(labels.features!.findIndex((f) => f.properties.road)).toBe(2)
  })

  test('typed width, cleared field, presets; 6 m fails high-rise road access', async ({ page }) => {
    await open(page)
    await loadSample(page)
    await designTab(page, 'A · Tower').click()
    const access = checkRow(page, 'High-rise road access')
    await roadWidth(page).fill('24')
    await expect(access).toContainText('road 24 m')
    await roadWidth(page).fill('')
    await expect(roadWidth(page)).toHaveValue('') // the field may stay empty mid-edit
    await expect(access).toContainText('road 24 m') // ...while the last valid width stays in use
    await roadWidth(page).pressSequentially('8')
    await expect(access).toContainText('road 8 m')
    const presets = page.getByRole('group', { name: 'Road width (m)' })
    for (const w of [6, 10, 16, 20, 30]) {
      await presets.getByRole('button', { name: String(w), exact: true }).click()
      await expect(roadWidth(page)).toHaveValue(String(w))
      await expect(presets.getByRole('button', { name: String(w), exact: true })).toHaveAttribute('aria-pressed', 'true')
      await expect(access).toContainText(`road ${w} m`)
    }
    await presets.getByRole('button', { name: '6', exact: true }).click()
    await expect(access.getByText('Fail', { exact: true })).toBeVisible()
    await presets.getByRole('button', { name: '30', exact: true }).click()
    await expect(access.getByText('Pass', { exact: true })).toBeVisible()
  })

  test('clearing the field then pressing the already-selected preset refills it', async ({ page }) => {
    await open(page)
    await loadSample(page) // 30 m
    await roadWidth(page).fill('')
    await page.getByRole('group', { name: 'Road width (m)' }).getByRole('button', { name: '30', exact: true }).click()
    await expect(roadWidth(page)).toHaveValue('30')
  })
})

test.describe('brief inputs', () => {
  test('zone and building type change the max floor area', async ({ page }) => {
    await open(page)
    await loadSample(page)
    const zone = page.getByRole('group', { name: 'Zone' })
    const type = page.getByRole('group', { name: 'Building type' })
    const gfa = tile(page, 'Max floor area')
    const seen: Record<string, string> = {}
    for (const z of ['ย.8', 'ย.9', 'ย.10']) {
      const before = await gfa.textContent()
      await zone.getByRole('button', { name: z }).click()
      if (z !== 'ย.9') await expect(gfa).not.toHaveText(before!)
      seen[z] = (await gfa.textContent())!
    }
    expect(new Set(Object.values(seen)).size).toBe(3)
    await zone.getByRole('button', { name: 'ย.8' }).click()
    const condo = await gfa.textContent()
    await type.getByRole('button', { name: 'Office' }).click()
    await expect(gfa).not.toHaveText(condo!)
    await expect(page.getByRole('banner')).toContainText('ย.8 · Office')
  })

  test('design tabs switch the map massing and the checklist', async ({ page }) => {
    await open(page)
    await loadSample(page)
    const colours = async () => [...new Set((await sourceData(page, 'design')).features!.map((f) => f.properties.color))]

    await designTab(page, 'Envelope').click()
    await expect(designTab(page, 'Envelope')).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(async () => (await sourceData(page, 'design')).features!.length).toBe(0)
    await expect(page.getByText('Rule checks appear here.')).toBeVisible()

    await designTab(page, 'A · Tower').click()
    await expect(checkRow(page, 'High-rise road access')).toBeVisible()
    await expect.poll(colours).toContain('#B36B00')
    expect(await colours()).not.toContain('#6A4FD1')
    await expect(tile(page, 'This design, floor area')).toBeVisible()

    await designTab(page, 'B · Courtyard').click()
    await expect(checkRow(page, 'Stays below high-rise')).toBeVisible()
    await expect(checkRow(page, 'High-rise road access')).toHaveCount(0)
    await expect.poll(colours).toContain('#6A4FD1')
    expect(await colours()).not.toContain('#B36B00')
  })
})

test.describe('replacing and editing a plot', () => {
  test('Draw a new plot, then Cancel, keeps the old plot', async ({ page }) => {
    await ready(page)
    await drawPlot(page)
    const before = await plotRing(page)
    const label = await roadButton(page).textContent()
    await drawBarButton(page).click()
    await expect(toolbar(page)).toBeVisible()
    expect(await currentStep(page)).toBe(1)
    await toolbar(page).getByRole('button', { name: 'Cancel' }).click()
    await expect(toolbar(page)).toBeHidden()
    expect(await plotRing(page)).toEqual(before)
    expect(await currentStep(page)).toBe(3)
    await expect(roadButton(page)).toHaveText(label!)
    await expect(page.getByText(/^(Feasible|Not feasible)$/)).toBeVisible()
    await expect(drawBarButton(page)).toHaveText('Draw a new plot')
  })

  test('Draw a new plot replaces the old one and guesses the road again', async ({ page }) => {
    await ready(page)
    await drawPlot(page)
    await goTo(page, mid(RATCHADA_NORTH[0], RATCHADA_NORTH[2]))
    await drawPlot(page, RATCHADA_NORTH)
    expect(await polygonCount(page)).toBe(1)
    expect((await plotRing(page))![0]).toEqual(RATCHADA_NORTH[0])
    await expect(roadButton(page)).toHaveText(ROAD_GUESSED)
    expect(await currentStep(page)).toBe(3)
  })

  test('New plot button in the brief panel starts a new drawing', async ({ page }) => {
    await ready(page)
    await drawPlot(page)
    await page.getByRole('button', { name: 'New plot', exact: true }).click()
    await expect(toolbar(page)).toBeVisible()
  })

  test('dragging a corner updates the results', async ({ page }) => {
    await ready(page)
    await drawPlot(page)
    await page.getByRole('group', { name: 'Camera view' }).getByRole('button', { name: 'Top' }).click()
    await settle(page)
    const ring = (await plotRing(page))!
    const land = await tile(page, 'Land').textContent()
    const labels = JSON.stringify(await sourceData(page, 'plot-labels'))
    const to: LngLat = [ring[2][0] - 0.00012, ring[2][1] + 0.00006]
    await drag(page, ring[2] as LngLat, to)
    await expect.poll(async () => (await plotRing(page))![2][0]).toBeLessThan(ring[2][0] - 0.00005)
    expect(await plotRing(page)).toHaveLength(5)
    await expect(tile(page, 'Land')).not.toHaveText(land!)
    expect(JSON.stringify(await sourceData(page, 'plot-labels'))).not.toBe(labels)
    await expect(roadButton(page)).toHaveText(ROAD_GUESSED)
  })

  test('adding a corner by dragging an edge midpoint keeps a road side', async ({ page }) => {
    await ready(page)
    await drawPlot(page)
    await page.getByRole('group', { name: 'Camera view' }).getByRole('button', { name: 'Top' }).click()
    await settle(page)
    const ring = (await plotRing(page))!
    const m = mid(ring[1], ring[2])
    await drag(page, m, [m[0] + 0.00006, m[1] + 0.00008])
    await expect.poll(async () => (await plotRing(page))!.length).toBe(6)
    expect(await currentStep(page)).toBe(3)
    await expect(roadButton(page)).not.toHaveText('Pick road edge')
    await expect(page.getByText(/^(Feasible|Not feasible)$/)).toBeVisible()
    const labels = await sourceData(page, 'plot-labels')
    expect(labels.features).toHaveLength(5)
    expect(labels.features!.filter((f) => f.properties.road)).toHaveLength(1)
  })
})

test.describe('help dialog', () => {
  test('opens from the navbar; Esc and backdrop close it; focus inside', async ({ page }) => {
    await open(page)
    const dialog = page.getByRole('dialog', { name: 'How to use Bangkok Envelope' })
    await page.getByRole('banner').getByRole('button', { name: 'How to use' }).click()
    await expect(dialog).toBeVisible()
    expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await page.getByRole('banner').getByRole('button', { name: 'How to use' }).click()
    await expect(dialog).toBeVisible()
    await page.mouse.click(20, 450) // backdrop, left of the centred dialog
    await expect(dialog).toBeHidden()

    await page.getByRole('banner').getByRole('button', { name: 'How to use' }).click()
    await dialog.getByRole('button', { name: 'Got it' }).click()
    await expect(dialog).toBeHidden()
  })

  test('opens from the coach card', async ({ page }) => {
    await open(page)
    await page.locator('[data-coach]').getByRole('button', { name: 'How to use' }).click()
    const dialog = page.getByRole('dialog', { name: 'How to use Bangkok Envelope' })
    await expect(dialog).toBeVisible()
    expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })
})

test.describe('place search', () => {
  const places = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', geometry: { type: 'Point', coordinates: [100.5604, 13.7376] }, properties: { name: 'Asok Station', city: 'Bangkok' } },
      { type: 'Feature', geometry: { type: 'Point', coordinates: [100.5348, 13.7462] }, properties: { name: 'Siam Paragon', street: 'Rama I Road', district: 'Pathum Wan' } },
    ],
  }

  test('type, ArrowDown + Enter picks a result and flies there', async ({ page }) => {
    let query = ''
    await page.route('https://photon.komoot.io/**', (r) => {
      query = new URL(r.request().url()).searchParams.get('q') ?? ''
      return r.fulfill({ json: places })
    })
    await open(page)
    const box = page.getByRole('combobox', { name: 'Search a place in Bangkok' })
    await box.pressSequentially('Siam', { delay: 30 })
    await expect(page.getByRole('option')).toHaveCount(2)
    expect(query).toBe('Siam')
    await box.press('ArrowDown')
    await expect(page.getByRole('option', { name: /Siam Paragon/ })).toHaveAttribute('aria-selected', 'true')
    await box.press('Enter')
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(box).toHaveValue('Siam Paragon, Rama I Road, Pathum Wan')
    await expect(page.locator('[data-coach]')).toHaveCount(0)
    await settle(page)
    const c = await camera(page)
    expect(Math.abs(c.lng - 100.5348)).toBeLessThan(1e-4)
    expect(Math.abs(c.lat - 13.7462)).toBeLessThan(1e-4)
  })

  test('a failing geocoder shows "Search is unavailable"', async ({ page, errors }) => {
    errors.allow(/status of 500/)
    await page.route('https://photon.komoot.io/**', (r) => r.fulfill({ status: 500, body: 'boom' }))
    await open(page)
    await page.getByRole('combobox', { name: 'Search a place in Bangkok' }).pressSequentially('Asok', { delay: 30 })
    await expect(page.getByText('Search is unavailable. Move the map to your plot instead.')).toBeVisible()
  })
})

test('camera bar: Overview, Street, Top, Side', async ({ page }) => {
  await open(page)
  await loadSample(page)
  const bar = page.getByRole('group', { name: 'Camera view' })
  const view = async (name: string) => {
    await bar.getByRole('button', { name }).click()
    await expect(bar.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
    await settle(page)
    return camera(page)
  }
  const top = await view('Top')
  expect(top.pitch).toBeCloseTo(0, 0)
  expect(Math.abs(top.bearing)).toBeLessThan(1)
  const street = await view('Street')
  expect(street.pitch).toBeCloseTo(72, 0)
  const side = await view('Side')
  expect(side.pitch).toBeCloseTo(75, 0)
  expect((((side.bearing - street.bearing) % 360) + 360) % 360).toBeCloseTo(90, 0)
  const overview = await view('Overview')
  expect(overview.pitch).toBeCloseTo(55, 0)
})

test('Thai and dark mode: html lang/class, Thai panels, no overflow, persists', async ({ page }) => {
  await open(page)
  await page.getByRole('group', { name: 'Language' }).getByRole('button', { name: 'TH' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await expect(page.getByRole('heading', { name: 'ขั้นตอน' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'โจทย์' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'ตรวจสอบว่าสร้างอะไรได้' })).toBeVisible()
  await page.getByRole('button', { name: 'เปลี่ยนเป็นโหมดมืด' }).click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await page.getByRole('button', { name: 'ลองใช้ที่ดินตัวอย่าง' }).first().click()
  await expect(page.getByText(/^(สร้างได้|สร้างไม่ได้)$/)).toBeVisible()
  await expect(page.getByText('อัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดิน (FAR)')).toBeVisible()
  for (const en of ['How it works', 'Brief', 'Checks', 'Max floor area', 'Camera view']) await expect(page.getByText(en, { exact: true })).toHaveCount(0)

  const overflow = await page.evaluate(() => {
    const bad = [...document.querySelectorAll('button, h2, label')]
      .filter((el) => (el as HTMLElement).offsetParent && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent?.trim())
    return { page: document.documentElement.scrollWidth - window.innerWidth, bad }
  })
  expect(overflow.page).toBeLessThanOrEqual(0)
  expect(overflow.bad, 'controls whose text overflows').toEqual([])

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'th')
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await expect(page.getByRole('heading', { name: 'ขั้นตอน' })).toBeVisible()
})

test.describe('mobile 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('map first, panels below, drawing still works', async ({ page }) => {
    await ready(page)
    const mapBox = (await page.getByRole('region', { name: '3D map of plot and allowed building envelope' }).boundingBox())!
    const [brief, result] = await page.getByRole('complementary').all()
    const briefBox = (await brief.boundingBox())!
    const resultBox = (await result.boundingBox())!
    expect(mapBox.y).toBeLessThan(briefBox.y)
    expect(briefBox.y).toBeGreaterThanOrEqual(mapBox.y + mapBox.height - 1)
    expect(resultBox.y).toBeGreaterThan(briefBox.y)
    expect(mapBox.width).toBeGreaterThan(380)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)

    await goTo(page, RATCHADA_CENTRE, 18) // the draw bar wraps under the search box on a phone; keep the plot below it
    await drawPlot(page)
    expect(await plotRing(page)).toHaveLength(5)
    await expect(roadButton(page)).toHaveText(ROAD_GUESSED)
    await expect(page.getByText(/^(Feasible|Not feasible)$/)).toBeAttached()
    const p = await px(page, RATCHADA[0])
    expect(p.x).toBeGreaterThan(0) // the camera framed the plot inside the narrow map
    expect(p.x).toBeLessThan(390)
  })
})

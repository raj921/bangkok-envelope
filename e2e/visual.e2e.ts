import { expect, test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'

// Visual QA: every first-time-user state at four viewports, saved as
// e2e/.results/shots/<state>-<viewport>-<theme>-<lang>.png (gitignored), plus a keyboard-only path.
// A .json beside each shot lists what a screenshot hides: tap targets under 44 px, text wider than
// its box, controls off-screen, and what (if anything) covers each plot corner.

type MapDev = {
  loaded(): boolean
  isMoving(): boolean
  jumpTo(o: { center: [number, number]; zoom: number }): void
  project(c: [number, number]): { x: number; y: number }
  getContainer(): HTMLElement
}

// SHOTS_DIR: Playwright empties outputDir (e2e/.results) at the start of every run, so a parallel run can wipe these.
const SHOTS = process.env.SHOTS_DIR ?? 'e2e/.results/shots'
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
]
// The sample plot on Ratchadaphisek Rd, drawn by hand here so the real draw flow is exercised.
const CORNERS: [number, number][] = [[100.560512, 13.73449], [100.560736, 13.734864], [100.560401, 13.735056], [100.560177, 13.734682]]
const CENTER: [number, number] = [100.560456, 13.734773]
const place = (name: string, coordinates: [number, number], p: Record<string, string>) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates },
  properties: { name, ...p },
})
const PHOTON = {
  type: 'FeatureCollection',
  features: [
    place('Queen Sirikit National Convention Center', [100.5597, 13.7236], { housenumber: '60', street: 'Ratchadaphisek Road', district: 'Khlong Toei' }),
    place('Asok Intersection', [100.5604, 13.7376], { street: 'Sukhumvit Road', district: 'Watthana' }),
    place('Ratchadaphisek Road', [100.5605, 13.7348], { city: 'Bangkok' }),
  ],
}

mkdirSync(SHOTS, { recursive: true })
test.describe.configure({ mode: 'parallel', timeout: 180_000 })

async function settle(page: Page) {
  await page.waitForTimeout(500) // let a camera move start before asking if it has stopped
  await page
    .waitForFunction(() => {
      const m = (window as unknown as { __map: MapDev }).__map
      return m.loaded() && !m.isMoving()
    }, null, { timeout: 20_000 })
    .catch(() => {}) // tiles still streaming: shoot what is there
  await page.waitForTimeout(1500)
}

async function boot(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => (window as unknown as { __map?: MapDev }).__map?.loaded())
  await settle(page)
}

const audit = (page: Page) =>
  page.evaluate((corners) => {
    const shown = (e: Element) => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight
    }
    const name = (e: Element) =>
      (e.getAttribute('aria-label') || (e as HTMLElement).innerText || (e as HTMLInputElement).placeholder || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 60)
    const size = (e: Element) => e.getBoundingClientRect()
    const controls = [...document.querySelectorAll('button, input, summary, a[href], [role=option]')].filter(shown)
    const m = (window as unknown as { __map: MapDev }).__map
    const box = m.getContainer().getBoundingClientRect()
    return {
      viewport: `${innerWidth}x${innerHeight}`,
      pageOverflowsX: document.documentElement.scrollWidth > innerWidth,
      under44: controls.filter((e) => size(e).width < 44 || size(e).height < 44).map((e) => `${name(e)} ${Math.round(size(e).width)}x${Math.round(size(e).height)}`),
      clipped: [...document.querySelectorAll('button, label, span, p, li, h2, h3')]
        .filter(shown)
        .filter((e) => getComputedStyle(e).display !== 'inline' && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1)
        .map(name),
      offscreen: controls.filter((e) => size(e).right > innerWidth + 1 || size(e).left < -1).map(name),
      plotCorners: corners.map((c) => {
        const p = m.project(c)
        const [x, y] = [box.left + p.x, box.top + p.y]
        const hit = document.elementFromPoint(x, y)
        const onMap = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
        return { x: Math.round(x), y: Math.round(y), onMap, coveredBy: hit && hit.tagName !== 'CANVAS' ? name(hit) : null }
      }),
    }
  }, CORNERS)

/** Full-page shot plus the parts a full-page shot cannot reach (scrolling <main> below 1024 px, scrolling side panels above). */
async function shot(page: Page, state: string) {
  await settle(page)
  const tag = await page.evaluate(() => `${innerWidth}x${innerHeight}-${document.documentElement.classList.contains('dark') ? 'dark' : 'light'}-${document.documentElement.lang}`)
  const base = `${SHOTS}/${state}-${tag}`
  await page.screenshot({ path: `${base}.png`, fullPage: true })
  writeFileSync(`${base}.json`, JSON.stringify(await audit(page), null, 1))
  const parts = await page.evaluate(() => {
    const m = document.querySelector('main')!
    return Math.ceil(m.scrollHeight / m.clientHeight - 0.05)
  })
  for (let i = 1; i < Math.min(parts, 4); i++) {
    await page.evaluate((i) => document.querySelector('main')!.scrollTo(0, i * document.querySelector('main')!.clientHeight), i)
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${base}-p${i + 1}.png` })
  }
  if (parts > 1) return page.evaluate(() => document.querySelector('main')!.scrollTo(0, 0))
  if (await page.evaluate(() => [...document.querySelectorAll('aside')].some((a) => a.scrollHeight > a.clientHeight + 4))) {
    await page.evaluate(() => document.querySelectorAll('aside').forEach((a) => a.scrollTo(0, a.scrollHeight)))
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${base}-end.png` })
    await page.evaluate(() => document.querySelectorAll('aside').forEach((a) => a.scrollTo(0, 0)))
  }
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, ...(viewport.width < 768 && { isMobile: true, hasTouch: true }) })

    test('first visit, help dialog, place search', async ({ page }) => {
      await page.route('https://photon.komoot.io/**', (r) => r.fulfill({ json: PHOTON }))
      await boot(page)
      await shot(page, 'first-visit')
      await page.getByRole('banner').getByRole('button', { name: 'How to use' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await shot(page, 'help')
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toBeHidden()
      await page.getByRole('combobox', { name: 'Search a place in Bangkok' }).fill('Ratchada')
      await expect(page.getByRole('option')).toHaveCount(3)
      await shot(page, 'search')
    })

    test('draw a plot, read the result, compare B, fail on a 6 m road', async ({ page }) => {
      await boot(page)
      await page.evaluate((center) => (window as unknown as { __map: MapDev }).__map.jumpTo({ center, zoom: 18.3 }), CENTER)
      await settle(page)
      await page.locator('[data-coach]').getByRole('button', { name: 'Draw plot' }).click()
      const pts = await page.evaluate((cs) => {
        const m = (window as unknown as { __map: MapDev }).__map
        const r = m.getContainer().getBoundingClientRect()
        return cs.map((c) => ({ x: r.left + m.project(c).x, y: r.top + m.project(c).y }))
      }, CORNERS)
      for (const [i, p] of pts.entries()) {
        await page.mouse.move(p.x, p.y, { steps: 4 })
        if (i === 2) await shot(page, 'drawing') // two corners placed, the third under the cursor
        await page.mouse.click(p.x, p.y)
        await page.waitForTimeout(300)
      }
      await page.getByRole('button', { name: 'Finish' }).click()
      await shot(page, 'result')
      await expect.soft(page.getByText(/^(Feasible|Not feasible)$/)).toBeVisible()
      await page.getByRole('button', { name: 'B · Courtyard' }).click()
      await shot(page, 'design-b')
      await page.getByRole('group', { name: 'Road width (m)' }).getByRole('button', { name: '6', exact: true }).click()
      await page.getByRole('button', { name: 'A · Tower' }).click()
      await shot(page, 'failing')
      await expect.soft(page.getByText('Fail', { exact: true }).first()).toBeVisible()
    })

    test('Thai: coach card, result, help', async ({ page }) => {
      await boot(page)
      await page.getByRole('button', { name: 'TH', exact: true }).click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'th')
      await shot(page, 'thai-coach')
      await page.getByRole('button', { name: 'ลองใช้ที่ดินตัวอย่าง' }).click()
      await shot(page, 'thai')
      await page.getByRole('banner').getByRole('button', { name: 'วิธีใช้' }).click()
      await shot(page, 'thai-help')
    })

    test('dark: coach card and result', async ({ page }) => {
      await boot(page)
      await page.getByRole('button', { name: 'Switch to dark mode' }).click()
      await expect(page.locator('html')).toHaveClass(/dark/)
      await shot(page, 'dark-coach')
      await page.getByRole('button', { name: 'Try a sample plot' }).first().click()
      await shot(page, 'dark')
    })
  })
}

test('keyboard only: sample plot, design tabs, help dialog', async ({ page }) => {
  await boot(page)
  const log: string[] = []
  const focused = () =>
    page.evaluate(() => {
      const e = document.activeElement as HTMLElement
      return (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().replace(/\s+/g, ' ')
    })
  const tabTo = async (label: RegExp, key = 'Tab', max = 60) => {
    for (let i = 1; i <= max; i++) {
      await page.keyboard.press(key)
      if (label.test(await focused())) return log.push(`${label} reached after ${i} x ${key}`)
    }
    throw new Error(`${label} not reached with ${max} x ${key}`)
  }
  // The focused control must paint an outline or a box-shadow ring; a crop of it goes to the shots folder.
  const ring = async (name: string) => {
    await page.waitForTimeout(400) // the ring is a box-shadow behind transition-all
    const s = await page.evaluate(() => {
      const st = getComputedStyle(document.activeElement!)
      const r = document.activeElement!.getBoundingClientRect()
      const alpha = (c: string) => (c.startsWith('rgba(') ? parseFloat(c.split(',').pop()!) : c.includes('/') ? parseFloat(c.split('/')[1]) : 1)
      const colors = st.boxShadow.match(/(rgba?|oklab|oklch|lab|color)\([^)]*\)/g) ?? []
      const ring = (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0) || colors.some((c) => alpha(c) > 0.1)
      return { ring, desc: `outline ${st.outlineStyle} ${st.outlineWidth} | box-shadow ${st.boxShadow}`, r: { x: r.x, y: r.y, w: r.width, h: r.height } }
    })
    log.push(`${name}: ${s.desc}`)
    const clip = { x: Math.max(s.r.x - 16, 0), y: Math.max(s.r.y - 16, 0), width: s.r.w + 32, height: s.r.h + 32 }
    await page.screenshot({ path: `${SHOTS}/kbd-${name}-1440x900-light-en.png`, clip })
    expect.soft(s.ring, `${name} shows no focus ring`).toBe(true)
  }

  await tabTo(/^Try a sample plot$/)
  await ring('sample')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Feasible', { exact: true })).toBeVisible()

  await tabTo(/^(Envelope|A · Tower|B · Courtyard)$/)
  await ring('design-tab')
  for (let i = 0; i < 3 && (await focused()) !== 'B · Courtyard'; i++) await page.keyboard.press('ArrowRight')
  log.push(`arrow keys moved focus to: ${await focused()}`)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'B · Courtyard' })).toHaveAttribute('aria-pressed', 'true')
  await shot(page, 'kbd-design-b')

  await tabTo(/^How to use$/, 'Shift+Tab')
  await ring('help-button')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  log.push(`focus inside dialog: ${await focused()}`)
  await ring('dialog-got-it')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  log.push(`focus after Esc: ${await focused()}`)
  writeFileSync(`${SHOTS}/kbd-log.txt`, log.join('\n'))
})

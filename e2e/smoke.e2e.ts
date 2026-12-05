import { expect, test, type Page } from '@playwright/test'

const ready = (page: Page) => page.waitForFunction(() => (window as unknown as { __map?: { loaded(): boolean } }).__map?.loaded())
// Visual hierarchy: at most one filled (primary) button on screen in any state.
const primaries = (page: Page) => page.locator('[data-slot=button][data-variant=default]:visible').count()

test('sample plot shows an envelope, two designs and a passing checklist', async ({ page }) => {
  await page.goto('/')
  await ready(page)
  expect(await primaries(page)).toBe(1) // the coach card's Draw plot
  await page.getByRole('button', { name: 'Try a sample plot' }).first().click()
  await expect(page.getByText('Feasible')).toBeVisible()
  expect(await primaries(page)).toBeLessThanOrEqual(1)
  const clipped = await page.evaluate(() =>
    [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent),
  )
  expect(clipped, 'button labels wider than their button').toEqual([])
  await expect(page.getByRole('list').getByText('Floor area ratio (FAR)')).toBeVisible()
  const features = await page.evaluate(() => {
    const m = (window as unknown as { __map: { getSource(id: string): { _data: unknown } } }).__map
    return JSON.stringify(m.getSource('envelope')._data).length
  })
  expect(features).toBeGreaterThan(100)
})

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  test('panels show at full height and the page scrolls as one', async ({ page }) => {
    await page.goto('/')
    await ready(page)
    const squeezed = await page.evaluate(() => [...document.querySelectorAll('main > aside')].filter((a) => a.scrollHeight > a.clientHeight + 1).length)
    expect(squeezed).toBe(0)
  })
})

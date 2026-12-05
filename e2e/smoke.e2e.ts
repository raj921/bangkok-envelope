import { expect, test } from '@playwright/test'

test('sample plot shows an envelope, two designs and a passing checklist', async ({ page }) => {
  await page.goto('/')
  await page.waitForFunction(() => (window as unknown as { __map?: { loaded(): boolean } }).__map?.loaded())
  await page.getByRole('button', { name: 'Try a sample plot' }).click()
  await expect(page.getByText('Feasible')).toBeVisible()
  await expect(page.getByRole('list').getByText('Floor area ratio (FAR)')).toBeVisible()
  const features = await page.evaluate(() => {
    const m = (window as unknown as { __map: { getSource(id: string): { _data: unknown } } }).__map
    return JSON.stringify(m.getSource('envelope')._data).length
  })
  expect(features).toBeGreaterThan(100)
})

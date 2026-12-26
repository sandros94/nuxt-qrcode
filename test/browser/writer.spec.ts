import { expect, test } from '@playwright/test'

test('loads the writer and reader independently and scans a real barcode', async ({ page }) => {
  const assets: URL[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('.wasm')) assets.push(new URL(request.url()))
  })
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'BarcodeDetector')
  })
  await page.goto('/')
  expect(assets).toHaveLength(0)
  await page.getByRole('button', { name: 'Write barcode' }).click()
  const buffer = await page.getByAltText('Code 128 ticket').screenshot()
  expect(assets.map((url) => url.pathname)).toEqual([expect.stringContaining('zxing_writer')])
  await page
    .locator('input[name=image]')
    .setInputFiles({ name: 'barcode.png', mimeType: 'image/png', buffer })
  await expect(page.getByRole('status')).toHaveText('Ticket 720')
  expect(assets.map((url) => url.pathname)).toEqual([
    expect.stringContaining('zxing_writer'),
    expect.stringContaining('zxing_reader'),
  ])
  expect(assets.every((url) => url.origin === new URL(page.url()).origin)).toBe(true)
})

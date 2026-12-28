import { readFile } from 'node:fs/promises'

import { expect, test } from '@playwright/test'
import { renderSVG, SVG_VARIANTS, toDataURL } from 'nuxt-qrcode/core'
import { toPNG } from 'nuxt-qrcode/png'

test('scans server PNGs and preserves the embedded logo and transparency', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'BarcodeDetector')
  })
  await page.goto('/')
  const image = toDataURL(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect fill="#008c38" width="1" height="1"/></svg>',
  )
  for (const variant of SVG_VARIANTS) {
    const value = `Ticket ${variant}`
    const svg = renderSVG(value, {
      minVersion: 3,
      ecc: 'H',
      background: 'transparent',
      variant,
      inset: { image },
    })
    const buffer = Buffer.from(await toPNG(svg, { width: 513, background: '#fcfaf8' }))
    const pixels = await page.evaluate(async (base64) => {
      const img = new Image()
      img.src = `data:image/png;base64,${base64}`
      await img.decode()
      const canvas = new OffscreenCanvas(img.width, img.height)
      const context = canvas.getContext('2d')!
      context.drawImage(img, 0, 0)
      return [0, 256].map((n) => [...context.getImageData(n, n, 1, 1).data])
    }, buffer.toString('base64'))
    expect(pixels, variant).toEqual([
      [252, 250, 248, 255],
      [0, 140, 56, 255],
    ])
    await page
      .locator('main > input[name=image]')
      .setInputFiles({ name: 'ticket.png', mimeType: 'image/png', buffer })
    await expect(page.getByRole('status'), variant).toHaveText(value)
  }
})

test('clips inline artwork to the padded square in SVG and PNG', async ({ page }) => {
  const svg = renderSVG('Ticket 720', {
    minVersion: 3,
    ecc: 'H',
    inset: {
      render: ({ size }) => `<rect width="${size * 2}" height="${size}" fill="#008c38"/>`,
    },
  })
  // 37 modules at 14 pixels each. The inset ends at 290.5 and the cutout at 294.
  const png = await toPNG(svg, { width: 518 })
  for (const src of [
    toDataURL(svg),
    `data:image/png;base64,${Buffer.from(png).toString('base64')}`,
  ]) {
    const pixels = await page.evaluate(async (source) => {
      const img = new Image()
      img.src = source
      await img.decode()
      const context = new OffscreenCanvas(518, 518).getContext('2d')!
      context.drawImage(img, 0, 0, 518, 518)
      return [259, 289, 292].map((x) => [...context.getImageData(x, 259, 1, 1).data])
    }, src)
    expect(pixels).toEqual([
      [0, 140, 56, 255],
      [0, 140, 56, 255],
      [255, 255, 255, 255],
    ])
  }
})

test('loads the local PNG converter only on demand and retries a failed download', async ({
  page,
}) => {
  const assets: URL[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('.wasm')) assets.push(new URL(request.url()))
  })
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'BarcodeDetector')
  })
  await page.route('**/*takumi*.wasm', (route) => route.abort(), { times: 1 })
  await page.goto('/')
  expect(assets).toHaveLength(0)

  const button = page.getByRole('button', { name: 'Download PNG' })
  await button.click()
  await expect(page.getByRole('status')).toContainText('Could not start the PNG converter')
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
  expect(download.suggestedFilename()).toBe('ticket.png')
  expect(assets).toHaveLength(2)
  for (const asset of assets) {
    expect(asset.origin).toBe(new URL(page.url()).origin)
    expect(asset.pathname).toContain('takumi')
  }
  const buffer = await readFile(await download.path())
  await page
    .locator('main > input[name=image]')
    .setInputFiles({ name: 'ticket.png', mimeType: 'image/png', buffer })
  await expect(page.getByRole('status')).toHaveText('Ticket 720')
})

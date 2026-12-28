import { expect, test } from '@playwright/test'
import { renderSVG, SVG_VARIANTS, toDataURL } from 'nuxt-qrcode/core'

test('scans all five SVG presets with an embedded icon', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'BarcodeDetector')
  })
  await page.goto('/')
  const image = toDataURL(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 3"><path fill="green" d="M1 0h1v1h1v1H2v1H1V2H0V1h1z"/></svg>',
  )
  for (const variant of SVG_VARIANTS) {
    const value = `Ticket ${variant}`
    const svg = renderSVG(value, { ecc: 'H', minVersion: 3, variant, inset: { image } })
    await page.evaluate(async (src) => {
      const img = new Image(296, 296)
      img.id = 'inset-code'
      img.src = src
      await img.decode()
      document.getElementById(img.id)?.remove()
      document.body.append(img)
    }, toDataURL(svg))
    const buffer = await page.locator('#inset-code').screenshot()
    await page
      .locator('main > input[name=image]')
      .setInputFiles({ name: 'ticket.png', mimeType: 'image/png', buffer })
    await expect(page.getByRole('status'), variant).toHaveText(value)
  }
})

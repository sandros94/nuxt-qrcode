import { expect, test } from '@playwright/test'
import { toDataURL } from 'nuxt-qrcode/core'
import { writeBarcode } from 'nuxt-qrcode/writer'

test('reads all writer formats locally without loading the writer in the browser', async ({
  page,
}) => {
  const assets: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('.wasm')) assets.push(request.url())
  })
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'BarcodeDetector')
  })
  await page.goto('/')
  const files = page.getByLabel('Read a barcode')
  for (const [format, value, decoded] of [
    ['isbn', '0306406152', '9780306406157'],
    ['ismn', 'M260000438', '9790260000438'],
    ['ean_13', '4006381333931', '4006381333931'],
    ['ean_8', '96385074', '96385074'],
    ['upc_a', '036000291452', '0036000291452'],
    ['upc_e', '04252614', '0042100005264'],
    ['code_128', 'Ticket 720', 'Ticket 720'],
  ] as const) {
    const source = toDataURL(await writeBarcode(value, { format }))
    const image = await page.evaluate(async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      canvas.getContext('2d')!.drawImage(img, 0, 0)
      return canvas.toDataURL().split(',')[1]!
    }, source)
    await files.setInputFiles({
      name: 'label.png',
      mimeType: 'image/png',
      buffer: Buffer.from(image, 'base64'),
    })
    await expect(page.getByRole('status'), format).toHaveText(decoded)
  }
  expect(assets).toEqual([expect.stringContaining('zxing_reader')])
})

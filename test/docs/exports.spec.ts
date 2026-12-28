import { expect, test } from '@playwright/test'

test('reads the same ticket from both center image examples', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (/hydration|mismatch/i.test(message.text())) errors.push(message.text())
  })
  const response = await page.goto('/recipes/icons')
  expect(await response!.text()).toContain('iconify--lucide')
  const icon = page.getByRole('img', { name: 'Ticket 720 with a Nuxt Icon' })
  const heart = icon.locator('svg svg.iconify--lucide')
  await expect(heart.locator('path')).toBeVisible()
  await expect(heart).toHaveAttribute('width', '4.5')
  await expect(heart).toHaveAttribute('height', '4.5')
  for (const example of [page.getByAltText('Ticket 720 with an embedded image'), icon]) {
    const buffer = await example.screenshot()
    await page.getByRole('button', { name: 'Scan a QR code or barcode' }).click()
    const dialog = page.getByRole('dialog', { name: 'Scan a QR code or barcode' })
    await dialog
      .getByLabel('Choose an image')
      .setInputFiles({ name: 'example.png', mimeType: 'image/png', buffer })
    await expect(dialog.locator('output')).toHaveText('Ticket 720')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  expect(errors).toEqual([])
})

function cameraTrack(element: Element) {
  if (!(element instanceof HTMLVideoElement && element.srcObject instanceof MediaStream)) {
    throw new Error('Expected a live video preview.')
  }
  return element.srcObject.getVideoTracks()[0]!
}

test.describe('scanner camera', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const canvas = document.createElement('canvas')
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: () => {
          const stream = canvas.captureStream(10)
          canvas.getContext('2d')!.fillRect(0, 0, canvas.width, canvas.height)
          return Promise.resolve(stream)
        },
      })
    })
  })

  test('keeps scanning and moves repeat results to the top without merging formats', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.addInitScript(() => {
      Object.defineProperty(window, 'BarcodeDetector', {
        value: class {
          static async getSupportedFormats() {
            return ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128']
          }

          async detect() {
            const { format, value } = document.body.dataset
            return value ? [{ format, rawValue: value }] : []
          }
        },
      })
    })
    await page.goto('/guide/reading')
    const scan = (format: string, value: string) =>
      page.evaluate(
        (code) => {
          Object.assign(document.body.dataset, code)
        },
        { format, value },
      )
    await scan('qr_code', 'Ticket 720')
    const guide = page.getByLabel('Local QR reader').first()
    await guide.getByRole('button', { name: 'Start camera' }).click()
    await expect(guide.locator('output')).toHaveText('Ticket 720')
    await expect(guide.locator('video')).toHaveCount(0)

    await page.getByRole('button', { name: 'Scan a QR code or barcode' }).click()
    const dialog = page.getByRole('dialog', { name: 'Scan a QR code or barcode' })
    const values = dialog.locator('output')
    await dialog.getByRole('button', { name: 'Start camera' }).click()
    await expect(values).toHaveText(['Ticket 720'])
    await scan('code_128', 'Ticket 720')
    await expect(values).toHaveText(['Ticket 720', 'Ticket 720'])
    await scan('qr_code', 'Ticket 721')
    await expect(values).toHaveText(['Ticket 721', 'Ticket 720', 'Ticket 720'])
    await scan('qr_code', 'Ticket 720')
    await expect(values).toHaveText(['Ticket 720', 'Ticket 721', 'Ticket 720'])
    await dialog.getByRole('button', { name: 'Stop camera' }).click()
    await expect(dialog.locator('video')).toHaveCount(0)
    const rows = dialog.getByRole('listitem')
    await expect(rows.first()).toContainText('QR code')
    await expect(rows.last()).toContainText('Code 128')
    await rows.nth(1).getByRole('button', { name: /Copy/ }).click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('Ticket 721')
    await dialog.getByRole('button', { name: 'Clear all' }).click()
    await expect(values).toHaveCount(0)
  })

  test('opening the scanner stops the guide camera and closing releases the scanner camera', async ({
    page,
  }) => {
    await page.goto('/guide/reading')
    await page.getByRole('button', { name: 'Start camera' }).click()
    await expect(page.locator('video')).toBeVisible()
    const guideTrack = await page.locator('video').evaluateHandle(cameraTrack)
    const open = page.getByRole('button', { name: 'Scan a QR code or barcode' })
    await open.click()
    await expect.poll(() => guideTrack.evaluate((track) => track.readyState)).toBe('ended')
    const dialog = page.getByRole('dialog', { name: 'Scan a QR code or barcode' })
    await dialog.getByRole('button', { name: 'Start camera' }).click()
    const video = dialog.locator('video')
    await expect(video).toBeVisible()
    const track = await video.evaluateHandle(cameraTrack)
    expect(await track.evaluate((camera) => camera.readyState)).toBe('live')
    await page.keyboard.press('Escape')
    await expect.poll(() => track.evaluate((camera) => camera.readyState)).toBe('ended')
    await expect(open).toBeFocused()
    await expect(page.locator('video')).toHaveCount(0)
  })
})

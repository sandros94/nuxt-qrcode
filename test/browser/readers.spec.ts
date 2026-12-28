import { expect, test } from '@playwright/test'

test.describe('Vite readers', () => {
  test('hydrates the server-rendered SVG and file controls', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (/hydration/i.test(message.text())) errors.push(message.text())
    })
    const response = await page.goto('/')
    const html = await response!.text()
    expect(html).toContain('<title>Entry ticket</title>')
    expect(html).toContain('type="file"')
    expect(html).toContain('qrcode-drop-zone')
    const link = page.getByRole('link', { name: 'Download SVG' })
    const href = await link.getAttribute('href')
    await page.getByLabel('Ticket number').fill('Ticket 303')
    await expect(link).not.toHaveAttribute('href', href!)
    expect(errors).toEqual([])
  })

  test('decodes a rendered ticket with a lazy, same-origin fallback', async ({ page }) => {
    const requests: URL[] = []
    page.on('request', (request) => requests.push(new URL(request.url())))
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'BarcodeDetector')
    })
    await page.goto('/')
    await page.getByLabel('Ticket number').fill('Ticket 302')
    const buffer = await page.locator('svg').screenshot()
    expect(requests.some((url) => url.pathname.endsWith('.wasm'))).toBe(false)

    await page
      .locator('main > input[name=image]')
      .setInputFiles({ name: 'ticket.png', mimeType: 'image/png', buffer })
    await expect(page.getByRole('status')).toHaveText('Ticket 302')
    expect(requests.some((url) => url.pathname.endsWith('.wasm'))).toBe(true)
    expect(requests.every((url) => url.origin === new URL(page.url()).origin)).toBe(true)
  })

  test('falls back when a native detector rejects files', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'BarcodeDetector', {
        value: class {
          static async getSupportedFormats() {
            return ['qr_code']
          }
          async detect() {
            document.body.dataset.nativeAttempt = 'true'
            throw new TypeError('File input not supported')
          }
        },
      })
    })
    await page.goto('/')
    const buffer = await page.locator('svg').screenshot()
    await page
      .locator('.qrcode-drop-zone input')
      .setInputFiles({ name: 'ticket.png', mimeType: 'image/png', buffer })
    await expect(page.getByRole('status')).toHaveText('Ticket 720')
    await expect(page.locator('body')).toHaveAttribute('data-native-attempt', 'true')
  })

  test('does not open a camera until requested and stops its tracks on unmount', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.locator('video')).toHaveCount(0)
    await page.getByRole('button', { name: 'Start camera' }).click()
    const video = page.locator('video')
    await expect(video).toBeVisible()
    const track = await video.evaluateHandle((element) => {
      if (!(element instanceof HTMLVideoElement && element.srcObject instanceof MediaStream)) {
        throw new Error('Expected the camera preview to have a live stream.')
      }
      return element.srcObject.getVideoTracks()[0]!
    })
    expect(await track.evaluate((stream) => stream.readyState)).toBe('live')

    await page.getByRole('button', { name: 'Stop camera' }).click()
    await expect.poll(() => track.evaluate((stream) => stream.readyState)).toBe('ended')
  })
})

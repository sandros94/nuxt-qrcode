import { readFile } from 'node:fs/promises'

import { expect, test } from '@playwright/test'
import { renderSVG } from 'uqr'

test('suggests a larger PNG without blocking small downloads', async ({ page }) => {
  await page.goto('/playground?minVersion=3#value=Ticket%20720')
  const width = page.getByLabel('PNG width (px)')
  await expect(width).toHaveAttribute('min', '37')
  await width.fill('38')
  await expect(width).toHaveAccessibleDescription(/148 px/)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const png = await download
  const buffer = await readFile(await png.path())
  expect(buffer.readUInt32BE(16)).toBe(38)
  await width.fill('74')
  await expect(width).toHaveAccessibleDescription('')
})

test('downloads a local PNG and scans it from the shortcut without opening the camera', async ({
  page,
}) => {
  const requests: string[] = []
  const errors: string[] = []
  page.on('request', (request) => requests.push(`${request.url()} ${request.postData() ?? ''}`))
  page.on('console', (message) => {
    if (/hydration|VUE_ROUTER_R0041/i.test(message.text())) errors.push(message.text())
  })
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'BarcodeDetector')
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () => {
        document.body.dataset.camera = 'requested'
        return Promise.reject(new DOMException('Denied', 'NotAllowedError'))
      },
    })
  })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/playground?variant=dots#value=local-7634')
  await expect(page.getByLabel('QR code content')).toHaveValue('local-7634')
  const width = page.getByLabel('PNG width (px)')
  await width.fill('28')
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeDisabled()
  await width.fill('513')
  await expect(page).toHaveURL(/playground\?variant=dots#value=local-7634$/)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const png = await download
  expect(png.suggestedFilename()).toBe('qrcode.png')
  const buffer = await readFile(await png.path())
  expect(buffer.readUInt32BE(16)).toBe(513)
  expect(buffer.readUInt32BE(20)).toBe(513)
  const open = page.getByRole('button', { name: 'Scan a QR code or barcode' })
  const dialog = page.getByRole('dialog', { name: 'Scan a QR code or barcode' })
  await open.click()
  await expect(dialog.getByLabel('Choose an image')).not.toHaveAttribute('capture')
  const input = dialog.getByLabel('Choose an image')
  const sample = { name: 'sample.png', mimeType: 'image/png', buffer }
  const blank = await dialog.getByRole('heading').screenshot()
  await input.setInputFiles([sample, { ...sample, name: 'blank.png', buffer: blank }])
  await expect(dialog.getByText(/No code found/)).toBeVisible()
  await expect(dialog.locator('output')).toHaveText('local-7634')
  await input.setInputFiles([sample, { ...sample, buffer: Buffer.from('not an image') }])
  await expect(dialog.getByText(/Couldn’t read this image/)).toBeVisible()
  await expect(dialog.locator('output')).toHaveText(['local-7634'])
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await open.click()
  await expect(dialog.getByLabel('Choose an image')).toBeVisible()
  await expect(dialog.locator('output')).toHaveCount(0)
  await expect(page.locator('body')).not.toHaveAttribute('data-camera', 'requested')
  await dialog.getByRole('button', { name: 'Start camera' }).click()
  await expect(dialog.getByText(/Allow camera access/)).toBeVisible()
  expect(requests.some((r) => r.includes('local-7634') || r.includes('/api/preview'))).toBe(false)
  expect(errors).toEqual([])
})

test('reads the same ticket from both center image examples', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (/hydration|mismatch/i.test(message.text())) errors.push(message.text())
  })
  const response = await page.goto('/qrcode/icons')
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

test('selects ISBN or ISMN from EAN-13 images without admitting other products', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'BarcodeDetector')
  })
  await page.goto('/barcodes')
  const write = page.getByRole('button', { name: 'Write barcode' })
  await write.click()
  const book = await page.getByAltText('Barcode for ISBN 0306406152').screenshot()
  await page.getByRole('combobox', { name: 'Example' }).selectOption('ismn')
  await write.click()
  const score = await page.getByAltText('Barcode for ISMN M260000438').screenshot()
  await page.getByRole('button', { name: 'Scan a QR code or barcode' }).click()
  const dialog = page.getByRole('dialog')
  const input = dialog.getByLabel('Choose an image')
  const formats = dialog.getByRole('combobox', { name: 'Scan for' })
  for (const [selection, buffer, digits] of [
    ['isbn', score, ''],
    ['isbn', book, '9780306406157'],
    ['ismn', book, ''],
    ['ismn', score, '9790260000438'],
  ] as const) {
    await formats.selectOption(selection)
    await input.setInputFiles({ name: 'code.png', mimeType: 'image/png', buffer })
    if (digits) {
      await expect(dialog.locator('output')).toHaveText(digits)
      await expect(dialog.getByRole('listitem')).toContainText('EAN-13')
      await dialog.getByRole('button', { name: 'Clear all' }).click()
    } else await expect(dialog.getByText(/No code found/)).toBeVisible()
  }
})

test('scans only the centered preview unless the full camera frame is selected', async ({
  page,
}) => {
  await page.addInitScript(
    (sources) => {
      Reflect.deleteProperty(window, 'BarcodeDetector')
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: async () => {
          const canvas = document.createElement('canvas')
          canvas.width = 720
          canvas.height = 1280
          const ctx = canvas.getContext('2d')!
          ctx.fillStyle = 'white'
          ctx.fillRect(0, 0, 720, 1280)
          for (const [index, src] of sources.entries()) {
            const img = new Image()
            img.src = src
            await img.decode()
            ctx.drawImage(img, 220, index ? 500 : 50, 280, 280)
          }
          const stream = canvas.captureStream(10)
          const timer = setInterval(() => {
            if (stream.active) ctx.fillRect(0, 0, 1, 1)
            else clearInterval(timer)
          }, 100)
          return stream
        },
      })
    },
    ['outside', 'inside'].map(
      (value) => `data:image/svg+xml;base64,${btoa(renderSVG(value, { border: 4 }))}`,
    ),
  )
  await page.goto('/qrcode/reading')
  await page.getByRole('button', { name: 'Scan a QR code or barcode' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Start camera' }).click()
  await expect(dialog.locator('output')).toHaveText(['inside'])
  await dialog.getByText('Scanner settings', { exact: true }).click()
  await dialog.getByLabel('Scan area').selectOption('frame')
  await expect(dialog.getByText('outside', { exact: true })).toBeVisible()
})

test('shows only available camera controls and applies edits on one track', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        const canvas = document.createElement('canvas')
        const stream = canvas.captureStream(10)
        canvas.getContext('2d')!.fillRect(0, 0, canvas.width, canvas.height)
        const settings = { focusMode: 'continuous', focusDistance: 20, torch: false, frameRate: 10 }
        Object.assign(stream.getVideoTracks()[0]!, {
          getCapabilities: () => ({
            torch: true,
            focusMode: ['manual', 'continuous'],
            focusDistance: { min: 10, max: 100, step: 5 },
            frameRate: { min: 5, max: 30 },
          }),
          getSettings: () => ({ ...settings }),
          async applyConstraints({ advanced = [], ...base }: { advanced?: object[] }) {
            Object.assign(settings, base, ...advanced)
            document.body.dataset.settings = JSON.stringify(settings)
          },
        })
        return stream
      },
    })
  })
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/barcodes/controls')
  await page.getByRole('button', { name: 'Scan a QR code or barcode' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Start camera' }).click()
  await dialog.getByText('Scanner settings', { exact: true }).click()
  const torch = dialog.getByRole('checkbox', { name: /Flashlight/ })
  await expect(torch).toBeVisible()
  const track = await dialog.locator('video').evaluateHandle(cameraTrack)
  await expect(dialog.getByLabel('Zoom')).toHaveCount(0)
  const focus = dialog.getByLabel('Focus distance')
  await expect(focus).toHaveCount(0)
  await dialog.getByRole('combobox', { name: 'Focus mode' }).selectOption('manual')
  await expect(focus).toHaveAttribute('step', '5')
  await focus.fill('35')
  await focus.blur()
  await torch.check()
  await expect(dialog.getByText(/reported on/)).toBeVisible()
  await torch.uncheck()
  await expect(dialog.getByText(/reported off/)).toBeVisible()
  expect(await track.evaluate((t) => t.readyState)).toBe('live')
  await expect(page.locator('body')).toHaveAttribute('data-settings', /"focusDistance":35/)
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
})

test('highlights the latest group and evicts the least recently seen result at 50', async ({
  page,
}) => {
  await page.clock.install()
  await page.addInitScript(() => {
    Object.defineProperty(window, 'BarcodeDetector', {
      value: class {
        static async getSupportedFormats() {
          return ['code_128']
        }
        async detect() {
          return document.body.dataset
            .codes!.split(',')
            .map((rawValue) => ({ format: 'code_128', rawValue }))
        }
      },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Scan a QR code or barcode' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Scan for').selectOption('code_128')
  const buffer = await dialog.getByRole('heading').screenshot()
  const scan = async (...codes: string[]) => {
    await page.evaluate((values) => {
      document.body.dataset.codes = values.join(',')
    }, codes)
    await dialog
      .getByLabel('Choose an image')
      .setInputFiles({ name: 'receipts.png', mimeType: 'image/png', buffer })
  }
  const rows = dialog.getByRole('listitem')
  const latest = rows.filter({ hasText: 'Latest' }).locator('output')
  await scan('100', '101', '101')
  await expect(latest).toHaveText(['100', '101'])
  await page.clock.fastForward(6000)
  await scan('100')
  await expect(latest).toHaveText(['100'])
  await page.clock.fastForward(5000)
  await expect(latest).toHaveText(['100'])
  await page.clock.fastForward(5100)
  await expect(latest).toHaveCount(0)
  await scan(...Array.from({ length: 49 }, (_, i) => String(i + 102)))
  await expect(rows).toHaveCount(50)
  await expect(rows.last().locator('output')).toHaveText('100')
  await expect(latest).toHaveCount(49)
})

test.describe('scanner camera', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const canvas = document.createElement('canvas')
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        value: () => {
          const stream = canvas.captureStream(10)
          const draw = () => canvas.getContext('2d')!.fillRect(0, 0, canvas.width, canvas.height)
          const timer = setInterval(() => {
            if (stream.active) draw()
            else clearInterval(timer)
          }, 100)
          draw()
          return Promise.resolve(stream)
        },
      })
    })
  })

  test('keeps scanning and highlights repeats in place without merging formats', async ({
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
            return value
              ? [
                  {
                    format,
                    rawValue: value,
                    boundingBox: new DOMRect(30, 30, 30, 30),
                    cornerPoints: [
                      { x: 30, y: 30 },
                      { x: 60, y: 30 },
                      { x: 60, y: 60 },
                      { x: 30, y: 60 },
                    ],
                  },
                ]
              : []
          }
        },
      })
    })
    await page.goto('/qrcode/reading')
    const scan = (format: string, value: string) =>
      page.evaluate(
        (code) => {
          Object.assign(document.body.dataset, code)
        },
        { format, value },
      )
    await scan('qr_code', 'Ticket 720')
    const guide = page
      .getByLabel('Local QR reader')
      .filter({ has: page.getByRole('button', { name: 'Start camera' }) })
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
    await expect(dialog.getByRole('listitem').last()).toContainText('Latest')
    await expect(values).toHaveText(['Ticket 721', 'Ticket 720', 'Ticket 720'])
    await dialog.getByRole('button', { name: 'Stop camera' }).click()
    await expect(dialog.locator('video')).toHaveCount(0)
    const rows = dialog.getByRole('listitem')
    await expect(rows.first()).toContainText('QR code')
    await expect(rows.nth(1)).toContainText('Code 128')
    await rows.first().getByRole('button', { name: /Copy/ }).click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('Ticket 721')
    await dialog.getByRole('button', { name: 'Clear all' }).click()
    await expect(values).toHaveCount(0)
  })

  test('opening the scanner stops the guide camera and closing releases the scanner camera', async ({
    page,
  }) => {
    await page.goto('/qrcode/reading')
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

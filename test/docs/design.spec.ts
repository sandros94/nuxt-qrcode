import { expect, test as base } from '@playwright/test'

import { renderSVG, toDataURL } from '../../src/runtime/core'

const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (/hydration/i.test(message.text())) errors.push(message.text())
    })
    await use(page)
    expect(errors).toEqual([])
  },
})

test.describe('QR code documentation', () => {
  test('the hero uses the active Nuxt UI colors without an extra frame', async ({ page }) => {
    await page.goto('/')
    const hero = page.getByRole('img', { name: 'Open the quick start' })
    const colors = await hero.evaluate((svg) => {
      svg.style.setProperty('--ui-primary', 'rgb(20, 39, 86)')
      svg.style.setProperty('--ui-bg', 'rgb(242, 243, 244)')
      return [
        getComputedStyle(svg.querySelector('path')!).fill,
        getComputedStyle(svg.querySelector('rect')!).fill,
      ]
    })
    expect(colors).toEqual(['rgb(20, 39, 86)', 'rgb(242, 243, 244)'])
    await expect(hero.locator('..')).toHaveCSS('padding', '0px')
  })

  test('the editor highlights changes locally and shows only the SVG margin', async ({ page }) => {
    await page.goto('/playground?invert=true#value=initial')
    const editor = page.getByRole('region', { name: 'QR code editor' })
    await expect(editor.getByLabel('QR code content')).toHaveValue('initial')
    await expect(editor.getByText('Live preview')).toHaveCount(0)
    const image = editor.getByRole('img')
    await expect(image.locator('..')).toHaveCSS('padding', '0px')
    await expect(image.locator('..')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

    await editor.getByLabel('QR code content').fill('Ticket </code><img src=x>')
    const snippet = editor.locator('pre code')
    await expect(snippet).toContainText('Ticket \\u003c/code>')
    expect(
      await snippet
        .locator('span')
        .evaluateAll((nodes) => new Set(nodes.map((node) => getComputedStyle(node).color)).size),
    ).toBeGreaterThan(1)
    await expect(editor.getByRole('img')).toHaveCount(1)
  })

  test('shows the error correction defaults and lets users request an exact level', async ({
    page,
  }) => {
    await page.goto('/playground#value=Ticket%20720')
    const image = page.getByAltText('QR code for the current content')
    const boost = page.getByRole('switch', { name: 'Boost error correction' })
    await expect(page.getByRole('combobox', { name: 'Error correction', exact: true })).toHaveText(
      'M',
    )
    await expect(boost).toBeChecked()
    await expect(image).toHaveAttribute(
      'src',
      toDataURL(renderSVG('Ticket 720', { ecc: 'Q', boostEcc: false })),
    )

    await boost.click()
    await expect(page).toHaveURL(/boostEcc=false/)
    await expect(image).toHaveAttribute(
      'src',
      toDataURL(renderSVG('Ticket 720', { ecc: 'M', boostEcc: false })),
    )
  })

  test('opens each area with its own topics and reference links', async ({ page }) => {
    await page.goto('/qrcode/styles')
    const header = page.locator('header').first()
    const sidebar = page.locator('aside').first()
    const group = sidebar.getByRole('button', { name: 'Customization' })
    const templates = sidebar.getByRole('link', { name: 'Templates' })
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await expect(templates.locator('[data-slot="linkLeadingIcon"]')).toBeVisible()
    await group.click()
    await expect(templates).toBeHidden()
    await group.click()
    await templates.click()
    await expect(page).toHaveURL('/qrcode/templates')
    await expect(page.getByText('shared/utils/ticket.ts', { exact: true })).toBeVisible()

    for (const [area, path, reference] of [
      ['Guide', '/guide', 'Nuxt configuration'],
      ['QRcode', '/qrcode', 'Core'],
      ['Barcodes', '/barcodes', 'Writer'],
    ] as const) {
      await header.getByRole('link', { name: area, exact: true }).click()
      await expect(page).toHaveURL(path)
      const topics = sidebar.locator('nav > ul > li > :is(a, button)')
      if (area === 'Guide') {
        await expect(topics).toHaveText(['Getting started', 'Deployment', 'Reference', 'Migration'])
      } else {
        await expect(topics.last()).toHaveText('Reference')
        await expect(topics.nth(2)).toHaveText('Export and share')
        await expect(topics.first()).toHaveText('Generation')
        await expect(topics.nth(1)).toHaveText('Customization')
        await expect(topics.nth(-2)).toHaveText('Reading')
      }
      const section = sidebar.getByRole('button', { name: 'Reference', exact: true })
      if ((await section.getAttribute('aria-expanded')) === 'false') await section.click()
      await expect(sidebar.getByRole('link', { name: reference, exact: true })).toBeVisible()
    }
    await expect(header.getByRole('link', { name: 'Reading', exact: true })).toHaveCount(0)
    await header.getByRole('link', { name: 'Playground', exact: true }).click()
    await expect(page).toHaveURL('/playground')
  })

  test('keeps published documentation pages reachable', async ({ request }) => {
    for (const [source, target] of [
      ['/generate/qrcode', '/qrcode'],
      ['/generate/use-qrcode', '/qrcode/vue'],
      ['/read/qrcode-stream', '/qrcode/reading#scan-with-a-camera'],
      ['/read/qrcode-capture', '/qrcode/reading#choose-a-saved-image'],
      ['/read/qrcode-drop-zone', '/qrcode/reading#drop-an-image'],
    ] as const) {
      for (const path of [source, `${source}/`]) {
        const response = await request.get(path, { maxRedirects: 0 })
        expect(response.status(), path).toBe(301)
        expect(response.headers().location).toBe(target)
      }
    }
    for (const path of ['/guide/installation', '/guide/configuration']) {
      expect((await request.get(path)).status(), path).toBe(200)
    }
    const index = await (await request.get('/llms.txt')).text()
    expect(index.match(/^## .+$/gm)).toEqual(['## Guide', '## QRcode', '## Barcodes'])
  })

  test('links the migration guide to the reader error codes', async ({ page }) => {
    await page.goto('/guide/migration/from-v0.4')
    const sidebar = page.locator('aside').first()
    const reference = sidebar.getByRole('button', { name: 'Reference', exact: true })
    if ((await reference.getAttribute('aria-expanded')) === 'false') await reference.click()
    await expect(sidebar.getByRole('link', { name: 'Errors', exact: true })).toHaveAttribute(
      'href',
      '/guide/errors',
    )
    await page.getByRole('link', { name: 'error.code', exact: true }).click()
    await expect(page).toHaveURL('/guide/errors#reader-codes')
    await expect(page.locator('#reader-codes')).toBeVisible()
    await expect(page.getByRole('cell', { name: 'CAMERA_PLAYBACK_FAILED' })).toBeVisible()
  })

  test('opens the versioned migration guide from installation', async ({ page }) => {
    await page.goto('/guide/installation')
    await page.getByRole('link', { name: 'migration guide', exact: true }).click()
    await expect(page).toHaveURL('/guide/migration/from-v0.4')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Migrating from 0.4')
    await expect(
      page.locator('aside').first().getByRole('link', { name: 'From 0.4' }),
    ).toBeVisible()
  })

  test('restores a design without sending content, then renders the same SVG on request', async ({
    page,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => requests.push(`${request.url()} ${request.postData() ?? ''}`))
    await page.goto(
      '/playground?foreground=142756&pixel=dots#value=local-sample%2B1%26x%3D%2526%23',
    )
    const field = page.getByLabel('QR code content')
    await expect(field).toHaveValue('local-sample+1&x=%26#')
    await field.fill(' local-sample + 🍵 ')
    await expect
      .poll(() => new URLSearchParams(new URL(page.url()).hash.slice(1)).get('value'))
      .toBe(' local-sample + 🍵 ')
    await page.reload()
    await expect(field).toHaveValue(' local-sample + 🍵 ')
    expect(
      requests.filter((url) => url.includes('local-sample') || url.includes('/api/preview')),
    ).toEqual([])

    const image = page.getByAltText('QR code for the current content')
    const src = await image.getAttribute('src')
    const response = page.waitForResponse('**/api/preview')
    await page.getByRole('button', { name: 'Preview on server' }).click()
    const preview = await response
    expect(preview.status()).toBe(200)
    expect(preview.headers()['cache-control']).toBe('no-store')
    expect(await preview.text()).toBe(
      renderSVG(' local-sample + 🍵 ', { foreground: '#142756', variant: { pixel: 'dots' } }),
    )
    await expect(page.getByText('Server preview', { exact: true })).toBeVisible()
    await expect(image).toHaveAttribute('src', src!)
  })

  test('keeps the local image available when previews are rate limited', async ({ page }) => {
    await page.route('**/api/preview', (route) => route.fulfill({ status: 429 }))
    await page.goto('/playground#value=Ticket%20720')
    await expect(page.getByLabel('QR code content')).toHaveValue('Ticket 720')
    const src = await page.getByAltText('QR code for the current content').getAttribute('src')
    const preview = page.getByRole('button', { name: 'Preview on server' })
    await preview.click()
    await expect(page.getByRole('alert')).toContainText('Too many preview requests')
    await expect(page.getByRole('link', { name: 'Download SVG' })).toHaveAttribute('href', src!)
    await page.unroute('**/api/preview')
    await preview.click()
    await expect(page.getByText('Server preview', { exact: true })).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('warns about history and session storage and clears the current fragment on reset', async ({
    page,
  }) => {
    await page.goto('/qrcode/downloads#value=example-58102')
    const field = page.getByLabel('QR code content')
    await expect(field).toHaveValue('example-58102')
    await expect(field).toHaveAccessibleDescription(/browser history and session storage/)

    const hash = await page
      .getByRole('button', { name: 'Reset', exact: true })
      .evaluate((button) => {
        if (!(button instanceof HTMLButtonElement)) throw new Error('Expected the reset button.')
        button.click()
        return location.hash
      })
    expect(hash).toBe('')
  })

  test('shows how error correction changes the grid without changing the message', async ({
    page,
  }) => {
    await page.goto('/qrcode#value=Ticket%20720')
    const editor = page.getByRole('region', { name: 'QR code editor' })
    await expect(editor.getByText('21 × 21 modules', { exact: false })).toBeVisible()
    await editor.getByLabel('Error correction').selectOption('H')
    await expect(editor.getByText('25 × 25 modules', { exact: false })).toBeVisible()
    await editor.getByRole('button', { name: 'Read this QR code' }).click()
    await expect(editor.getByText('Read: Ticket 720')).toBeVisible()
  })

  test('keeps edits across section jumps and restores inherited marker styles', async ({
    page,
  }) => {
    await page.goto('/qrcode?marker=rounded&markerRadius=0.8#value=initial')
    const field = page.getByLabel('QR code content')
    await expect(field).toHaveValue('initial')
    await field.fill('Ticket 720')
    await expect(page).toHaveURL(/#value=Ticket%20720$/)
    await page.locator('a[href="#choose-the-output"]').last().click()
    await expect(page).toHaveURL(/#choose-the-output$/)
    await expect(field).toHaveValue('Ticket 720')
    await page.goBack()
    await expect(field).toHaveValue('Ticket 720')
    await page.getByRole('link', { name: 'Open in playground' }).click()
    await expect(page).toHaveURL(/\/playground\?/)
    await expect(field).toHaveValue('Ticket 720')
    await expect(page.getByLabel('Inner markers Radius')).toHaveValue('0.8')
    const inner = page.getByRole('combobox', { name: 'Inner markers' })
    await expect(inner).toHaveText('rounded')
    await inner.click()
    await expect(page.getByRole('option', { name: 'rounded' })).toBeVisible()
    await expect(page.getByRole('option', { name: 'dots' })).toHaveCount(0)
  })

  test('serves cacheable SVG only for valid public designs', async ({ request }) => {
    const image = await request.get('/api/v1/qr.svg?value=+Hello+&foreground=142756')
    expect(image.status()).toBe(200)
    expect(image.headers()['content-type']).toContain('image/svg+xml')
    expect(image.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
    expect(image.headers()['netlify-vary']).toBe('query')
    expect(await image.text()).toBe(renderSVG(' Hello ', { foreground: '#142756' }))

    for (const query of [
      'value=a&value=b',
      'value=x&foreground=red',
      'value=x&template=ticket',
      'value=x&border=999',
      'value=',
      'value=123456789012345678901234567890&maxVersion=1&ecc=H',
    ]) {
      const invalid = await request.get(`/api/v1/qr.svg?${query}`)
      expect(invalid.status(), query).toBe(400)
      expect(invalid.headers()['cache-control']).toBe('no-store')
    }
    const oversized = await request.get(`/api/v1/qr.svg?value=${'a'.repeat(4096)}`)
    expect(oversized.status()).toBe(414)
    expect(oversized.headers()['cache-control']).toBe('no-store')
    const invalid = await request.post('/api/preview', {
      data: { value: 'sample', template: 'ticket' },
    })
    expect(invalid.status()).toBe(400)
    expect(invalid.headers()['cache-control']).toBe('no-store')
  })

  test('writes a book label locally only after a click', async ({ page }) => {
    const requests: URL[] = []
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.pathname.includes('zxing_') && url.pathname.endsWith('.wasm')) requests.push(url)
    })
    await page.goto('/barcodes')
    const field = page.getByLabel('ISBN', { exact: true })
    await field.fill('123')
    const write = page.getByRole('button', { name: 'Write barcode' })
    await write.click()
    await expect(page.getByText('Enter a valid ISBN', { exact: false })).toBeVisible()
    expect(requests).toEqual([])
    await field.fill('0306406152')
    await write.click()
    await expect(page.getByAltText('Barcode for ISBN 0306406152')).toBeVisible()
    expect(requests).toHaveLength(1)
    expect(requests[0]!.origin).toBe(new URL(page.url()).origin)
    expect(requests[0]!.pathname).toContain('zxing_writer')
  })

  test('can write again after the local writer fails to load', async ({ page }) => {
    await page.route('**/*zxing_writer*.wasm', (route) => route.abort())
    await page.goto('/barcodes')
    const write = page.getByRole('button', { name: 'Write barcode' })
    await write.click()
    await expect(page.getByText('Could not load the writer.', { exact: false })).toBeVisible()

    await page.unroute('**/*zxing_writer*.wasm')
    await write.click()
    await expect(page.getByAltText('Barcode for ISBN 0306406152')).toBeVisible()
  })

  test('can scan again after the local reader fails to load', async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'BarcodeDetector')
    })
    await page.route('**/*zxing_reader*.wasm', (route) => route.abort())
    await page.goto('/guide/quick-start#value=Ticket%20720')
    await expect(page.getByLabel('QR code content')).toHaveValue('Ticket 720')
    const buffer = await page.getByAltText('QR code for the current content').screenshot()
    const image = { name: 'ticket.png', mimeType: 'image/png', buffer }
    const input = page.locator('input[name=image]')
    await input.setInputFiles(image)
    await expect(page.getByText('Could not load the reader.', { exact: false })).toBeVisible()

    await page.unroute('**/*zxing_reader*.wasm')
    await input.setInputFiles(image)
    await expect(page.locator('output').filter({ hasText: 'Ticket 720' })).toBeVisible()
  })

  test('keeps scan results local and the camera off on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.addInitScript(() => {
      Reflect.deleteProperty(window, 'BarcodeDetector')
    })
    await page.goto('/guide/quick-start#value=sample-58102')
    await expect(page.getByLabel('QR code content')).toHaveValue('sample-58102')
    const buffer = await page.getByAltText('QR code for the current content').screenshot()
    const requests: string[] = []
    page.on('request', (request) => requests.push(`${request.url()} ${request.postData() ?? ''}`))
    await page.goto('/qrcode/reading')
    await expect(page.getByRole('button', { name: 'Start camera' })).toBeVisible()
    await expect(page.locator('video')).toHaveCount(0)
    const input = page.locator('input[name=image]')
    await expect(input).not.toHaveAttribute('capture')
    const blank = await page.getByRole('heading', { level: 1 }).screenshot()
    await input.setInputFiles([
      { name: 'ticket.png', mimeType: 'image/png', buffer },
      { name: 'blank.png', mimeType: 'image/png', buffer: blank },
    ])
    const result = page.locator('output').filter({ hasText: 'sample-58102' })
    await expect(page.getByText(/No QR code found\./)).toBeVisible()
    await expect(result).toHaveText('sample-58102')
    expect(page.url()).not.toContain('sample-58102')
    expect(requests.some((r) => r.includes('sample-58102') || r.includes('ticket.png'))).toBe(false)
    await page.getByRole('button', { name: 'Clear all' }).click()
    await expect(page.locator('output').filter({ hasText: 'sample-58102' })).toHaveCount(0)
  })
})

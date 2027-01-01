import { readFile } from 'node:fs/promises'

import { expect, test } from '@playwright/test'

const samples = {
  code_128: 'Ticket 720',
  ean_13: '4006381333931',
  ean_8: '96385074',
  upc_a: '036000291452',
  upc_e: '04252614',
  isbn: '0306406152',
  ismn: 'M260000438',
}

test('serves embeddable barcodes and uncached previews with identical SVG', async ({ request }) => {
  for (const [format, value] of Object.entries(samples)) {
    const params = { format, value, scale: '2', showText: 'false' }
    const image = await request.get('/api/v1/barcode.svg', { params })
    expect(image.status(), format).toBe(200)
    expect(image.headers()['content-type']).toContain('image/svg+xml')
    expect(image.headers()['cache-control']).toBe('public, max-age=31536000, immutable')
    expect(image.headers()['netlify-vary']).toBe('query')
    expect(image.headers()['content-security-policy']).toContain('sandbox')
    expect(await image.text()).toMatch(/^<svg .*<path .*<\/svg>$/s)
    expect(await image.text()).not.toContain('<text')
    const preview = await request.post('/api/preview/barcode', { data: params })
    expect(preview.status()).toBe(200)
    expect(preview.headers()['cache-control']).toBe('no-store')
    expect(await preview.text()).toBe(await image.text())
  }
  const text = await request.get('/api/v1/barcode.svg', {
    params: { format: 'code_128', value: 'Tea & <cake>' },
  })
  expect(await text.text()).toContain('Tea &amp; &lt;cake&gt;')
})

test('rejects invalid barcode requests without caching errors', async ({ request }) => {
  for (const query of [
    'value=A',
    'format=code_128',
    'format=code_128&value=',
    'format=ean_13&value=4006381333932',
    'format=code_128&value=A&value=B',
    'format=code_128&format=isbn&value=A',
    'format=code_128&value=A&scale=9',
    'format=code_128&value=A&showText=0',
    'format=code_128&value=A&template=x',
    'format=code_128&value=A&output=png',
    'format=qr_code&value=A',
    `format=code_128&value=${'a'.repeat(201)}`,
  ]) {
    const response = await request.get(`/api/v1/barcode.svg?${query}`)
    expect(response.status(), query).toBe(400)
    expect(response.headers()['cache-control']).toBe('no-store')
  }
  expect((await request.get(`/api/v1/barcode.svg?value=${'x'.repeat(4096)}`)).status()).toBe(414)
  for (const data of [
    { format: 'code_128', value: ['x'] },
    { format: 'code_128', value: 'x', image: 'x' },
  ]) {
    const response = await request.post('/api/preview/barcode', { data })
    expect(response.status()).toBe(400)
    expect(response.headers()['cache-control']).toBe('no-store')
  }
  expect(
    (await request.post('/api/preview/barcode', { data: { value: 'x'.repeat(33000) } })).status(),
  ).toBe(413)
})

test('renders a scannable ticket before hydration and changes the label locally', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  const response = await page.goto('/barcodes/customization')
  const image = page.getByAltText('Barcode for Ticket 720')
  const src = await image.getAttribute('src')
  expect(await response!.text()).toContain(`src="${src}"`)
  expect(requests.some((url) => url.includes('zxing_writer'))).toBe(false)
  await page.getByRole('switch', { name: 'Show text' }).click()
  await expect(image).not.toHaveAttribute('src', src!)
  expect(requests.filter((url) => url.includes('zxing_writer'))).toHaveLength(1)
  expect(requests.some((url) => url.includes('/api/'))).toBe(false)
  await page.getByRole('button', { name: 'Read this barcode' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Ticket 720' })).toBeVisible()
})

test('shows the export size and keeps local downloads when a host returns HTML', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/playground/barcodes')
  const image = page.getByAltText('Barcode for Ticket 720')
  const size = () =>
    image.evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      return `${img.naturalWidth} × ${img.naturalHeight} px`
    })
  const initial = await size()
  await expect(page.getByText(initial)).toBeVisible()
  await page.getByLabel('Module width').selectOption('4')
  await expect(page.getByText(initial)).toHaveCount(0)
  await expect(page.getByText(await size())).toBeVisible()
  const src = await image.getAttribute('src')
  await page.route('**/api/preview/barcode', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<html>Missing route</html>' }),
  )
  await page.getByRole('button', { name: 'Preview on server' }).click()
  await expect(page.getByRole('alert')).toContainText('SVG')
  await expect(image).toHaveAttribute('src', src!)
  await expect(page.getByRole('link', { name: 'Download SVG' })).toHaveAttribute('href', src!)
})

test('shares editable barcodes without sending the value until a server action', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  await page.setViewportSize({ width: 320, height: 720 })
  const requests: string[] = []
  page.on('request', (request) => requests.push(`${request.url()} ${request.postData() ?? ''}`))
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (/hydration/i.test(message.text())) errors.push(message.text())
  })
  await page.goto('/playground')
  await page.getByRole('link', { name: 'Barcodes', exact: true }).last().click()
  await expect(page).toHaveURL(/\/playground\/barcodes$/)
  const field = page.getByLabel('Barcode value')
  const input = 'A+B & 7462#'
  await field.fill(input)
  await page.getByLabel('Module width').selectOption('2')
  await page.getByRole('switch', { name: 'Show text' }).click()
  await page.getByRole('button', { name: 'Copy design link' }).click()
  const copy = () => page.evaluate(() => navigator.clipboard.readText())
  const link = new URL(await copy())
  expect(decodeURIComponent(link.hash)).toBe(`#value=${input}`)
  expect(link.searchParams.get('showText')).toBe('false')
  expect(link.searchParams.has('value')).toBe(false)
  await page.goto(link.href)
  await expect(field).toHaveValue(input)
  await expect(page.getByLabel('Module width')).toHaveValue('2')
  const img = page.getByAltText(`Barcode for ${input}`)
  await expect(img).toBeVisible()
  const src = await img.getAttribute('src')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const png = await readFile(await (await download).path())
  expect(png.readUInt32BE(16)).toBeGreaterThan(png.readUInt32BE(20))
  await expect(page.getByRole('link', { name: 'Download SVG' })).toHaveAttribute('href', src!)
  await page.getByRole('button', { name: 'Copy public image URL' }).click()
  const url = new URL(await copy())
  expect(url.pathname).toBe('/api/v1/barcode.svg')
  expect(url.searchParams.get('value')).toBe(input)
  expect(requests.some((r) => r.includes('7462') || r.includes('/api/preview'))).toBe(false)
  const response = page.waitForResponse('**/api/preview/barcode')
  await page.getByRole('button', { name: 'Preview on server' }).click()
  const preview = await response
  await expect(page.getByText('Server preview', { exact: true })).toBeVisible()
  expect(await preview.text()).toBe(await (await page.request.get(url.href)).text())
  await expect(img).toHaveAttribute('src', src!)
  await page.getByLabel('Barcode format').selectOption('ean_13')
  await field.fill('123')
  await expect(page.getByRole('button', { name: 'Copy public image URL' })).toBeDisabled()
  await expect(page.getByRole('alert')).toContainText('EAN-13')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  expect(errors).toEqual([])
})

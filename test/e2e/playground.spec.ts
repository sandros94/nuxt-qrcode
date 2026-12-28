import { randomUUID } from 'node:crypto'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { $fetch, fetch, setup } from '@nuxt/test-utils/e2e'
import { afterAll, describe, expect, it } from 'vitest'

import { renderSVG, SVG_VARIANTS, toDataURL } from '../../src/runtime/core'

describe('playground e2e', async () => {
  // Keep the shared production server outside the workspace so missing dependencies can't resolve from it.
  const dir = join(tmpdir(), `nuxt-qrcode-${randomUUID()}`)
  afterAll(() => rm(dir, { recursive: true, force: true }))
  await setup({
    rootDir: fileURLToPath(new URL('../../playgrounds/basic', import.meta.url)),
    dev: false,
    nuxtConfig: { nitro: { output: { dir } } },
  })

  it('serves a PNG with the deployed converter', async () => {
    const response = await fetch('/api/ticket.png')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')

    const png = Buffer.from(await response.arrayBuffer())
    expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
    expect(png.readUInt32BE(16)).toBe(512)
    expect(png.readUInt32BE(20)).toBe(512)
  })

  it('renders a book barcode with the server writer', async () => {
    const svg = await $fetch<string>('/api/book.svg', { responseType: 'text' })
    const html = await $fetch<string>('/book')

    expect(svg).toMatch(/^<svg .*<path .*<\/svg>$/s)
    expect(html).toContain(`src="data:image/svg+xml;base64,${btoa(svg)}"`)
  })

  describe('POST /api/generate', () => {
    it.each(['https://example.com', ' test '])('returns a pixelated SVG for %j', async (data) => {
      const image = await $fetch('/api/generate', { method: 'POST', body: { data } })

      const svg = renderSVG(data, { variant: 'pixelated' })
      expect(image).toBe(toDataURL(svg.replace('<rect', '<title>Playground QR code</title><rect')))
    })

    it.each([{}, { data: '   ' }, { data: 1 }])('rejects %j with 400', async (body) => {
      await expect($fetch('/api/generate', { method: 'POST', body })).rejects.toMatchObject({
        statusCode: 400,
      })
    })
  })

  describe('page rendering', () => {
    it('links to both scanners from the index', async () => {
      const html = await $fetch<string>('/')

      expect(html).toContain('href="/quick"')
      expect(html).toContain('href="/full"')
    })

    it.each(['/quick', '/full'])(
      'renders the camera preview on %s without starting a stream',
      async (route) => {
        const html = await $fetch<string>(route)

        expect(html).toContain('<video')
        expect(html).toContain('playsinline')
      },
    )

    it('renders a QR code and offers every variant', async () => {
      const html = await $fetch<string>('/generate')

      expect(html).toContain('<title>Playground QR code</title>')

      for (const variant of SVG_VARIANTS) {
        expect(html).toContain(`<option value="${variant}"`)
      }
    })
  })
})

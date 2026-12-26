import { fileURLToPath } from 'node:url'

import { $fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, it, expect } from 'vitest'

describe('playground e2e', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('../../playgrounds/basic', import.meta.url)),
  })

  describe('POST /api/generate', () => {
    it('returns svg base64 for valid data', async () => {
      const data = await $fetch('/api/generate', {
        method: 'POST',
        body: { data: 'https://example.com' },
      })
      expect(data).toContain('data:image/svg+xml;base64,')
    })

    it('returns valid base64 that decodes to svg', async () => {
      const data = (await $fetch('/api/generate', {
        method: 'POST',
        body: { data: 'test' },
      })) as string
      const base64 = data.replace('data:image/svg+xml;base64,', '')
      const decoded = atob(base64)
      expect(decoded).toContain('<svg')
      expect(decoded).toContain('</svg>')
    })

    it('rejects missing data with 400', async () => {
      const error = await $fetch('/api/generate', {
        method: 'POST',
        body: {},
      }).catch((e: any) => e)
      expect((error as any)?.statusCode).toBe(400)
    })

    it('rejects empty string data with 400', async () => {
      const error = await $fetch('/api/generate', {
        method: 'POST',
        body: { data: '   ' },
      }).catch((e: any) => e)
      expect((error as any)?.statusCode).toBe(400)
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
  })
})

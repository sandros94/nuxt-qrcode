import { describe, expect, it, vi } from 'vitest'

import { toDataURL } from '../../src/runtime/core'

describe('toDataURL', () => {
  it.each(['', '<svg/>', '<svg><title>Entrée 🎟️</title></svg>'])(
    'encodes the UTF-8 bytes of %j',
    (svg) => {
      const bytes = new TextEncoder().encode(svg)

      expect(toDataURL(svg)).toBe(
        `data:image/svg+xml;base64,${btoa(String.fromCharCode(...bytes))}`,
      )
    },
  )

  it('encodes a large SVG when typed arrays lack native Base64 support', () => {
    const svg = `<svg><title>${'A'.repeat(400_000)}</title></svg>`
    const bytes = new TextEncoder().encode(svg)
    Object.defineProperty(bytes, 'toBase64', { value: undefined })
    const encoder = vi.spyOn(TextEncoder.prototype, 'encode').mockReturnValueOnce(bytes)

    try {
      expect(toDataURL(svg)).toBe(`data:image/svg+xml;base64,${btoa(svg)}`)
    } finally {
      encoder.mockRestore()
    }
  })
})

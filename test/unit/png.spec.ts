import { describe, expect, it } from 'vitest'

import { renderSVG } from '../../src/runtime/core'
import { toPNG } from '../../src/runtime/png'

describe('toPNG', () => {
  it('converts independently sized QR codes concurrently', async () => {
    const svg = renderSVG('Ticket 720')
    const images = await Promise.all([toPNG(svg), toPNG(svg, { width: 513 })])
    for (const [index, bytes] of images.entries()) {
      expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
      const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      expect(header.getUint32(16)).toBe(512 + index)
      expect(header.getUint32(20)).toBe(512 + index)
    }
  })

  it.each([0, -1, 0.5, 4097, NaN, Infinity])('rejects invalid width %s', async (width) => {
    await expect(toPNG(renderSVG('Hi'), { width })).rejects.toThrow(RangeError)
  })

  it('rejects a payload or image URL instead of drawing an empty PNG', async () => {
    await expect(toPNG('Ticket 720')).rejects.toThrow(TypeError)
    await expect(toPNG('https://example.com/image.svg')).rejects.toThrow(TypeError)
  })
})

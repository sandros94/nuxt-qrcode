import { describe, expect, it } from 'vitest'

import { encode, renderSVG, SVG_VARIANTS } from '../../src/runtime/core'

describe('renderSVG', () => {
  const qr = encode('TEST', { border: 1, ecc: 'L', boostEcc: false })

  it('uses the same modules for circle and dots without changing the markers', () => {
    expect(renderSVG(qr, { variant: { pixel: 'circle' } })).toBe(
      renderSVG(qr, { variant: { pixel: 'dots' } }),
    )
  })

  it('draws each dark module outside the three markers exactly once', () => {
    const expected = new Set<string>()

    for (const [row, cells] of qr.data.entries()) {
      for (const [column, dark] of cells.entries()) {
        if (!dark) continue
        if (row < 8 && (column < 8 || column >= 15)) continue
        if (row >= 15 && column < 8) continue
        expected.add(`${column},${row}`)
      }
    }

    const svg = renderSVG(qr, { pixelSize: 1 })
    const positions = Array.from(svg.matchAll(/M(\d+,\d+)h1v1h-1z/g), ([, point]) => point)

    expect(positions).toHaveLength(expected.size)
    expect(new Set(positions)).toEqual(expected)
  })

  it('combines a square grid, stroked rings and dotted centers', () => {
    const svg = renderSVG(qr, {
      variant: { marker: 'circle', inner: 'dots' },
      foreground: 'red',
      pixelSize: 20,
      pixelPadding: 0.2,
      radius: { marker: 1, inner: 0.5 },
    })

    expect(svg).toContain('shape-rendering="crispEdges"')
    expect(svg.match(/rx="60" fill="none" stroke="red" stroke-width="20"/g)).toHaveLength(3)
    expect(svg.match(/rx="4"/g)).toHaveLength(3 * 9)
    expect(svg).toMatch(/x="62"\s+y="62"\s+width="16"\s+height="16"\s+rx="4"\s+fill="red"/)
  })

  it('draws 24 dots per ring around a single solid center', () => {
    const svg = renderSVG(qr, { variant: { marker: 'dots', inner: 'default' } })

    expect(svg.match(/rx="4.5"/g)).toHaveLength(3 * 24)
    expect(svg.match(/width="60" height="60"/g)).toHaveLength(3)
  })

  it.each(SVG_VARIANTS.filter((variant) => variant !== 'circle'))(
    'renders %s modules with square markers',
    (pixel) => {
      expect(renderSVG(qr, { variant: { pixel } })).toMatchSnapshot()
    },
  )

  describe('uniform variants', () => {
    const matrix = encode('https://github.com/sandros94/nuxt-qrcode', {
      border: 1,
      ecc: 'L',
      boostEcc: false,
    })

    it.each(SVG_VARIANTS)('draws all three parts with %s', (variant) => {
      const svg = renderSVG(matrix, { variant })

      expect(svg).toBe(
        renderSVG(matrix, { variant: { pixel: variant, marker: variant, inner: variant } }),
      )
      expect(svg).toMatchSnapshot()
    })
  })
})

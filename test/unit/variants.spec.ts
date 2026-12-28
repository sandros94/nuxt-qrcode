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

    const svg = renderSVG(qr)
    const positions = Array.from(svg.matchAll(/M(\d+,\d+)h1v1h-1z/g), ([, point]) => point)

    expect(positions).toHaveLength(expected.size)
    expect(new Set(positions)).toEqual(expected)
  })

  it('combines a square grid, stroked rings and solid centers', () => {
    const svg = renderSVG(qr, {
      variant: { marker: 'circle', inner: 'default' },
      foreground: 'red',
      pixelPadding: 0.2,
      radius: { marker: 1, inner: 0.5 },
    })

    expect(svg).toContain('shape-rendering="crispEdges"')
    expect(svg.match(/rx="3" fill="none" stroke="red" stroke-width="1"/g)).toHaveLength(3)
    expect(svg.match(/width="3" height="3" fill="red"/g)).toHaveLength(3)
  })

  it('keeps all three finder patterns solid even when dots have maximum padding', () => {
    const svg = renderSVG(qr, { variant: 'dots', pixelPadding: 1 })
    expect(svg).toBe(renderSVG(qr, { variant: { pixel: 'dots' }, pixelPadding: 1 }))
    expect(svg.match(/width="3" height="3"/g)).toHaveLength(3)
    expect(svg.match(/<path /g)).toHaveLength(3)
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

      const marker = variant === 'dots' ? 'default' : variant
      expect(svg).toBe(renderSVG(matrix, { variant: { pixel: variant, marker, inner: marker } }))
      expect(svg).toMatchSnapshot()
    })
  })
})

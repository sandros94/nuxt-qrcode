import { encode as encodeMatrix } from 'uqr'
import { describe, expect, it } from 'vitest'

import { encode, renderSVG, SVG_VARIANTS, type SVGStyle } from '../../src/runtime/core'

const payload = 'https://github.com/sandros94/nuxt-qrcode'

describe('encode', () => {
  it('defaults to a four-module quiet zone on every side', () => {
    expect(encode('TEST')).toEqual(encodeMatrix('TEST', { border: 4, ecc: 'H' }))
  })

  it('selects the smallest version for M even when L would fit a smaller version', () => {
    const url = 'https://nuxt.com'

    expect(encode(url).version).toBe(2)
    expect(encode(url, { ecc: 'L', maxVersion: 1 }).version).toBe(1)
    expect(() => encode(url, { maxVersion: 1 })).toThrow(RangeError)
  })

  it('boosts to the strongest level that fits without increasing the version', () => {
    const ticket = 'Ticket 720'
    const expected = encodeMatrix(ticket, { border: 4, ecc: 'Q', boostEcc: false })

    expect(encode(ticket)).toEqual(expected)
    expect(encode(ticket, { ecc: 'L' })).toEqual(expected)
    expect(encode(ticket, { ecc: 'H' }).version).toBeGreaterThan(expected.version)
  })

  it('uses exactly M or the specified level when boosting is off', () => {
    const options = { border: 4, boostEcc: false }

    expect(encode('TEST', { boostEcc: false })).toEqual(
      encodeMatrix('TEST', { ...options, ecc: 'M' }),
    )
    expect(encode('TEST', { ecc: 'L', boostEcc: false })).toEqual(
      encodeMatrix('TEST', { ...options, ecc: 'L' }),
    )
  })

  it('rejects invalid border sizes even when requesting only the matrix', () => {
    expect(encode('TEST', { border: 0 }).size).toBe(21)
    expect(() => encode('TEST', { border: 0.5 })).toThrow(RangeError)
  })
})

describe('renderSVG', () => {
  it('renders a standalone SVG with the default background and foreground', () => {
    const svg = renderSVG(payload)

    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 /)
    expect(svg).toContain('<rect fill="white"')
    expect(svg).toContain('<path fill="black"')
    expect(svg).toMatch(/<\/svg>$/)
  })

  it('renders the same content consistently and distinguishes different payloads', () => {
    const svg = renderSVG('hello')

    expect(svg).toBe(renderSVG('hello'))
    expect(svg).not.toBe(renderSVG('world'))
  })

  it('accepts numeric byte arrays', () => {
    const bytes = [72, 101, 108, 108, 111]

    expect(renderSVG(bytes)).toBe(renderSVG(encodeMatrix(bytes, { ecc: 'H', border: 4 })))
  })

  it('applies dot padding exactly once', () => {
    const svg = renderSVG('ticket', { variant: 'dots', pixelPadding: 0.4 })
    const sides = Array.from(svg.matchAll(/width="([^"]+)"/g), (match) => Number(match[1])).slice(
      1,
      -3,
    )

    expect(sides.length).toBeGreaterThan(0)
    expect(new Set(sides)).toEqual(new Set([0.6]))
  })

  it('keeps dots inside their cells at the maximum padding', () => {
    expect(renderSVG('ticket', { variant: 'dots', pixelPadding: 1 })).not.toMatch(
      /(?:width|height)="-/,
    )
  })

  it('rejects invalid matrix dimensions before writing SVG attributes', () => {
    const qr = encode('sample')
    for (const size of [0, qr.size + 1, NaN]) {
      expect(() => renderSVG({ ...qr, size })).toThrow(RangeError)
    }
    // @ts-expect-error Untyped callers can supply a string where SVG expects a number.
    expect(() => renderSVG({ ...qr, size: String(qr.size) })).toThrow(RangeError)
  })

  it('keeps color values inside their SVG attributes', () => {
    const svg = renderSVG('sample', { foreground: 'a"b&c', background: '<white>' })

    expect(svg).toContain('fill="a&quot;b&amp;c"')
    expect(svg).toContain('fill="&lt;white&gt;"')
  })

  it.each([-1, 0.1, 256])('rejects invalid border %s before encoding', (border) => {
    expect(renderSVG('sample', { border: 0 })).toContain('<svg')
    expect(() => renderSVG('sample', { border })).toThrow(RangeError)
  })

  describe('variants', () => {
    it.each(SVG_VARIANTS)('renders with variant "%s"', (variant) => {
      expect(renderSVG(payload, { variant })).toMatchSnapshot()
    })

    it('renders with different pixel and marker variants', () => {
      const variant = { pixel: 'dots', marker: 'rounded', inner: 'circle' } as const

      expect(renderSVG(payload, { variant })).toMatchSnapshot()
    })
  })

  describe('radius options', () => {
    it.each([
      ['applies single number radius', { radius: 0.8 }],
      ['applies per-part radius', { radius: { pixel: 0.2, marker: 0.8, inner: 0.5 } }],
      ['applies radius with variant', { variant: 'rounded', radius: { pixel: 0.3, marker: 0.7 } }],
    ] satisfies [string, SVGStyle][])('%s', (_, style) => {
      expect(renderSVG(payload, style)).toMatchSnapshot()
    })
  })

  it.each(['L', 'H'] as const)('uses the requested exact ECC level %s', (ecc) => {
    const options = { ecc, boostEcc: false, border: 4 }

    expect(renderSVG(payload, options)).toBe(renderSVG(encodeMatrix(payload, options)))
  })

  it('produces different output for different ECC levels', () => {
    expect(renderSVG(payload, { ecc: 'L' })).not.toBe(renderSVG(payload, { ecc: 'H' }))
  })

  describe('with a matrix', () => {
    it.each([0, 1, 4, 9])('preserves a %i-module quiet zone and the chosen ECC', (border) => {
      const matrix = encode(payload, { border, ecc: 'H' })
      const style = { variant: 'dots', radius: 0.8 } as const

      const svg = renderSVG(matrix, style)

      expect(svg).toBe(renderSVG(payload, { ...style, border, ecc: 'H' }))
      expect(svg).toContain(`viewBox="0 0 ${matrix.size} ${matrix.size}"`)
      expect(svg).not.toBe(renderSVG(matrix))
    })
  })
})

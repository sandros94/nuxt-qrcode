import { describe, expect, it } from 'vitest'

import { encode, renderSVG, type SVGStyle } from '../../src/runtime/core'

describe('renderSVG', () => {
  const qr = encode('TEST')

  it.each([
    { name: 'default', style: {}, paper: 'white', ink: 'black' },
    {
      name: 'custom',
      style: { background: '#FFF', foreground: '#000' },
      paper: '#FFF',
      ink: '#000',
    },
    { name: 'inverted', style: { invert: true }, paper: 'black', ink: 'white' },
    {
      name: 'inverted custom',
      style: { background: '#142756', foreground: 'transparent', invert: true },
      paper: 'transparent',
      ink: '#142756',
    },
  ])('draws $name colors', ({ style, paper, ink }) => {
    const svg = renderSVG(qr, style)

    expect(svg).toContain(`<rect fill="${paper}"`)
    expect(svg).toContain(`<path fill="${ink}"`)
  })

  it.each(['transparent', ' NONE ', '#abc0', '#14275600'])(
    'rejects invisible module paint %s',
    (background) => {
      expect(renderSVG(qr, { background })).toContain('<svg')
      expect(() => renderSVG(qr, { background, invert: true })).toThrow(RangeError)
      expect(() => renderSVG(qr, { foreground: background })).toThrow(RangeError)
    },
  )

  it('uses one viewBox unit per module, including the border', () => {
    const svg = renderSVG(qr)

    expect(svg).toContain(`viewBox="0 0 ${qr.size} ${qr.size}"`)
    expect(svg).toContain(`width="${qr.size}" height="${qr.size}"`)
  })

  it.each([
    { name: 'square modules', style: {}, explicit: { variant: 'default' } },
    {
      name: 'dot size and spacing',
      style: { variant: 'dots' },
      explicit: { variant: 'dots', radius: 0.5, pixelPadding: 0.1 },
    },
    {
      name: 'inherited center variant',
      style: { variant: { pixel: 'dots', marker: 'rounded' } },
      explicit: { variant: { pixel: 'dots', marker: 'rounded', inner: 'rounded' } },
    },
    {
      name: 'independent center variant',
      style: { variant: { inner: 'circle' } },
      explicit: { variant: { pixel: 'default', marker: 'default', inner: 'circle' } },
    },
  ] satisfies { name: string; style: SVGStyle; explicit: SVGStyle }[])(
    'resolves $name',
    ({ style, explicit }) => {
      expect(renderSVG(qr, style)).toBe(renderSVG(qr, explicit))
    },
  )

  it.each([
    { name: 'shared radius', radius: 0.8, explicit: { pixel: 0.8, marker: 0.8, inner: 0.8 } },
    {
      name: 'inherited center radius',
      radius: { pixel: 0.2, marker: 0.9 },
      explicit: { pixel: 0.2, marker: 0.9, inner: 0.9 },
    },
    {
      name: 'zero center radius',
      radius: { marker: 0.7, inner: 0 },
      explicit: { pixel: 0.5, marker: 0.7, inner: 0 },
    },
  ])('resolves $name', ({ radius, explicit }) => {
    const svg = renderSVG(qr, { variant: 'circle', radius })

    expect(svg).toBe(renderSVG(qr, { variant: 'circle', radius: explicit }))
  })

  it.each([
    { radius: -1, pixelPadding: -0.5, side: 1, corner: 0 },
    { radius: 0.5, pixelPadding: 0.2, side: 0.8, corner: 0.2 },
    { radius: 2, pixelPadding: 0, side: 1, corner: 0.5 },
    { radius: 1, pixelPadding: 1.5, side: 0, corner: 0 },
  ])(
    'clamps radius $radius and padding $pixelPadding',
    ({ radius, pixelPadding, side, corner }) => {
      const svg = renderSVG(qr, { variant: 'dots', radius, pixelPadding })

      expect(svg).toContain(`width="${side}"`)
      expect(svg).toContain(`rx="${corner}"`)
    },
  )

  it.each([0, 1, 2, 4, 9])('places exactly three markers inside a border of %i', (border) => {
    const matrix = encode('TEST', { border })
    const last = matrix.size - border - 7

    const svg = renderSVG(matrix)
    const centers = Array.from(
      svg.matchAll(/<rect x="(\d+)" y="(\d+)" width="3" height="3"/g),
      ([, x, y]) => [Number(x), Number(y)],
    )

    expect(centers).toEqual([
      [border + 2, border + 2],
      [last + 2, border + 2],
      [border + 2, last + 2],
    ])
  })
})

import { describe, expect, expectTypeOf, it } from 'vitest'

import { defineTemplate, encode, renderSVG, toDataURL } from '../../src/runtime/core'

describe('defineTemplate', () => {
  it('preserves literal types and merges partial overrides without mutating a shared template', () => {
    const template = defineTemplate({
      variant: { pixel: 'dots', marker: 'circle' },
      radius: { marker: 0.3 },
      foreground: '#142756',
    })
    expectTypeOf(template.variant.pixel).toEqualTypeOf<'dots'>()

    const options = {
      template,
      variant: { pixel: 'rounded' },
      radius: { pixel: 0.4 },
      border: 0,
    } as const
    expect(renderSVG('ticket', options)).toBe(
      renderSVG('ticket', {
        variant: { pixel: 'rounded', marker: 'circle' },
        radius: { marker: 0.3, pixel: 0.4 },
        foreground: '#142756',
        border: 0,
      }),
    )
    expect(renderSVG('ticket', { template })).toBe(renderSVG('ticket', { ...template }))
  })

  it('inherits undefined parts while keeping explicit zero values', () => {
    const template = defineTemplate({ variant: { marker: 'circle' }, radius: { marker: 1 } })
    const svg = renderSVG('ticket', {
      template,
      variant: { pixel: 'dots', marker: undefined },
      radius: { pixel: 0, marker: undefined },
    })

    expect(svg).toBe(
      renderSVG('ticket', {
        variant: { pixel: 'dots', marker: 'circle' },
        radius: { pixel: 0, marker: 1 },
      }),
    )
  })

  it('decorates the same body in raw SVG, data URLs and pre-encoded matrices', () => {
    const template = defineTemplate({
      render: ({ body, size, qr }) => `<title>v${qr.version} at ${size}</title>${body}`,
    })
    const qr = encode('ticket', { border: 4 })
    const svg = renderSVG(qr, { template })

    expect(svg).toContain('<title>v1 at 29</title>')
    expect(svg).toBe(renderSVG('ticket', { template }))
    expect(toDataURL(svg)).toBe(`data:image/svg+xml;base64,${btoa(svg)}`)
  })
})

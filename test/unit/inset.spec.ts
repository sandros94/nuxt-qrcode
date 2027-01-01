import { describe, expect, it, vi } from 'vitest'

import { defineTemplate, encode, renderSVG, toDataURL } from '../../src/runtime/core'

describe('center images', () => {
  it('centers a reference in module units with fractional padding', () => {
    const image = '/brand.svg?light&dark="x"'
    const template = defineTemplate({ inset: { image, modules: 5, padding: 0.5 } })
    const svg = renderSVG('Ticket', { template, minVersion: 2 })
    expect(svg).toContain('<image x="14.5" y="14.5" width="4" height="4"')
    expect(svg).toContain('href="/brand.svg?light&amp;dark=&quot;x&quot;"')
  })

  it('renders trusted markup in the padded square before applying the outer template', () => {
    const template = defineTemplate({
      inset: {
        modules: 5,
        render: ({ size }) => `<circle cx="${size / 2}" cy="${size / 2}" r="1"/>`,
      },
      render: ({ body }) => `<g transform="translate(1 0)">${body}</g>`,
    })
    const qr = encode('Ticket', { minVersion: 3 })
    const svg = renderSVG(qr, { template })
    expect(svg).toContain(
      '<svg x="16.25" y="16.25" width="4.5" height="4.5" overflow="hidden"><circle cx="2.25" cy="2.25" r="1"/></svg></g>',
    )
    expect(svg).not.toContain('<image')
    expect(renderSVG('Ticket', { minVersion: 3, template })).toBe(svg)
  })

  it('validates the cutout before calling the renderer and preserves callback errors', () => {
    const cause = new Error('Logo unavailable')
    const render = vi.fn<() => string>(() => {
      throw cause
    })
    expect(() => renderSVG('Hi', { minVersion: 7, inset: { render } })).toThrow(RangeError)
    expect(render).not.toHaveBeenCalled()
    expect(() => renderSVG('Hi', { inset: { render } })).toThrow(cause)
    expect(render).toHaveBeenCalledExactlyOnceWith({ size: 2.5 })
  })

  it('rejects ambiguous inset sources and non-string callback results', () => {
    const both = { image: '/logo.svg', render: () => '<path/>' }
    const deferred = { render: async () => '<path/>' }
    // @ts-expect-error JavaScript callers can supply conflicting sources.
    expect(() => renderSVG('Hi', { inset: both })).toThrow(TypeError)
    // @ts-expect-error Inline rendering is synchronous.
    expect(() => renderSVG('Hi', { inset: deferred })).toThrow(TypeError)
  })

  it('accepts embedded SVG images and refuses active URLs or raw markup', () => {
    const icon = '<svg xmlns="http://www.w3.org/2000/svg"/>'
    expect(renderSVG('Hi', { inset: { image: toDataURL(icon) } })).toContain(
      'href="data:image/svg+xml;base64,',
    )
    for (const image of ['javascript:alert(1)', 'data:text/html;base64,QQ==', icon, '']) {
      expect(() => renderSVG('Hi', { inset: { image } })).toThrow(TypeError)
    }
  })

  it('disables only the template inset without running its callback', () => {
    const render = vi.fn<() => string>(() => '<circle/>')
    const template = defineTemplate({ foreground: 'navy', inset: { render } })
    const qr = encode('Ticket')
    expect(renderSVG(qr, { template, inset: false })).toBe(renderSVG(qr, { foreground: 'navy' }))
    expect(render).not.toHaveBeenCalled()
    expect(renderSVG(qr, { template, inset: undefined })).toContain('<circle/>')
  })

  it('reserves the same cutout without an image and leaves the original matrix intact', () => {
    const qr = encode('Ticket')
    const before = renderSVG(qr)
    const blank = renderSVG(qr, { inset: { modules: 3 } })
    expect(blank).not.toBe(before)
    expect(blank).not.toContain('<image')
    expect(renderSVG(qr)).toBe(before)
  })

  const image = '/icon.svg'
  const blocked = [7, 8, 9, 10, 11, 12, 13, 21, 22, 23, 24, 25, 26, 27, 35, 37, 38, 40]
  const supported = Array.from({ length: 40 }, (_, i) => i + 1).filter((v) => !blocked.includes(v))

  it.each(blocked)('rejects even a one-module inset on version %i', (version) => {
    const qr = encode('Hi', { minVersion: version, maxVersion: version })
    const reason = `Version ${version} has a central alignment pattern`
    expect(() => renderSVG(qr, { inset: { image } })).toThrow(reason)
    expect(() => renderSVG(qr, { inset: { image, modules: 1 } })).toThrow(RangeError)
    expect(renderSVG(qr, { template: { inset: { image } }, inset: false })).toBe(renderSVG(qr))
  })

  it.each(supported)('keeps the default inset centered on version %i', (version) => {
    const qr = encode('Hi', { minVersion: version, maxVersion: version, border: version % 5 })
    const side = [1, 36, 39].includes(version) ? 2.5 : 4.5
    const offset = (qr.size - side) / 2
    expect(renderSVG(qr, { inset: { image } })).toContain(
      `<image x="${offset}" y="${offset}" width="${side}" height="${side}"`,
    )
  })

  it('rejects explicit widths that overlap a reserved pattern or split modules', () => {
    const qr = encode('Hi', { minVersion: 36 })
    expect(() => renderSVG(qr, { inset: { image, modules: 5 } })).toThrow(/3 modules/i)
    for (const modules of [-1, 0, 2, 5, 21]) {
      expect(() => renderSVG('Hi', { inset: { image, modules } })).toThrow(RangeError)
    }
  })
})

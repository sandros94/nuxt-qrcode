import { describe, expect, it } from 'vitest'

import {
  designHash,
  designQuery,
  parseDesign,
  publicImageURL,
  readPayload,
} from '../../docs/shared/utils/design'

describe('shareable designs', () => {
  it('round-trips styling and encoding without putting content in the query', () => {
    const settings = {
      foreground: '#142756',
      variant: { pixel: 'dots', inner: 'rounded' },
      radius: { marker: 0 },
      border: 0,
      boostEcc: false,
      invert: true,
    } as const
    const query = designQuery(settings)
    expect(query).not.toHaveProperty('value')
    expect(parseDesign(query)).toEqual(settings)
    expect(readPayload('#installation')).toBeUndefined()
  })

  it.each(['', ' +? & #中文\n', 'https://test.example/?x=1#h', '%26%2B'])(
    'preserves %j in the fragment',
    (value) => {
      expect(readPayload(designHash(value))).toBe(value)
    },
  )

  it('builds a stable public URL only for a valid explicit payload', () => {
    expect(publicImageURL(' Hi ', { foreground: '#142756', border: 3 })).toBe(
      '/api/v1/qr.svg?border=3&foreground=142756&value=+Hi+',
    )
    expect(() => publicImageURL('a'.repeat(9000), {})).toThrow(RangeError)
  })

  it('only serializes supported settings when a caller passes a full rendering preset', () => {
    const preset = { border: 5, inset: { image: '/logo.svg' }, template: { foreground: '#112233' } }
    expect(designQuery(preset)).toEqual({ border: '5' })
    expect(publicImageURL('Hi', preset)).toBe('/api/v1/qr.svg?border=5&value=Hi')
    const inline = { ...preset, inset: { render: () => '<path/>' } }
    expect(designQuery(inline)).toEqual({ border: '5' })
    expect(publicImageURL('Hi', inline)).toBe('/api/v1/qr.svg?border=5&value=Hi')
  })

  it.each([
    { template: 'bad' },
    { inset: '/logo.svg' },
    { 'inset.render': '<path/>' },
    { value: 'private' },
    { variant: 'bad' },
    { foreground: 'url(x)' },
    { pixelSize: '8' },
    { marker: 'dots' },
    { inner: 'dots' },
    { border: ['1', '2'] },
    { minVersion: '3', maxVersion: '2' },
    { pixelPadding: '1.2' },
    { border: '17' },
    { variant: 'circle', pixel: 'dots' },
  ])('rejects invalid parameters %j', (query) => {
    expect(() => parseDesign(query)).toThrow(RangeError)
  })
})

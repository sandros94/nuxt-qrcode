import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { createApp, isReadonly, ref, type Ref, shallowReactive, watchSyncEffect } from 'vue'

import { useQRcode, type UseQRcodeOptions } from '../../../src/runtime/app/composables/use-qrcode'
import { renderSVG, type QRcodeOptions, type SVGVariant } from '../../../src/runtime/core'
import { installQRcode } from '../../../src/runtime/vue'

describe('useQRcode', () => {
  const payload = 'https://github.com/sandros94/nuxt-qrcode'

  it.each([
    ['default options', {}],
    ['custom color', { background: 'transparent', foreground: '#F0F' }],
    ['custom variant', { variant: 'pixelated' }],
    ['custom radius', { radius: 0.5 }],
    ['custom variant and radius', { variant: 'rounded', radius: { pixel: 0.3, marker: 0.7 } }],
    [
      'different pixel and marker variants',
      { variant: { pixel: 'dots', marker: 'rounded', inner: 'circle' } },
    ],
    ['different borders', { border: 9 }],
  ] satisfies [string, UseQRcodeOptions][])('%s', (_, options) => {
    expect(useQRcode(payload, options).value).toMatchSnapshot()
  })

  it('never returns a previous ticket after encoding or rendering fails', () => {
    const value = ref('A')
    const foreground = ref('black')
    const svg = useQRcode(value, { foreground, maxVersion: 1 })

    expectTypeOf(svg).toEqualTypeOf<Readonly<Ref<string>>>()
    expect(isReadonly(svg)).toBe(true)
    expect(svg.value).toBe(renderSVG('A'))

    value.value = 'b'.repeat(100)
    for (const color of ['black', 'navy']) {
      foreground.value = color
      expect(() => svg.value).toThrow(expect.objectContaining({ code: 'DATA_TOO_LONG' }))
      expect(() => svg.value).toThrow(expect.objectContaining({ code: 'DATA_TOO_LONG' }))
    }

    value.value = 'B'
    foreground.value = 'transparent'
    expect(() => svg.value).toThrow(RangeError)
    expect(() => svg.value).toThrow(RangeError)
    foreground.value = 'black'
    expect(svg.value).toBe(renderSVG('B'))
  })

  it('recovers in a reactive consumer when a missing byte is supplied again', () => {
    const bytes = ref([65, 66])
    const onEncoded = vi.fn<() => void>()
    const svg = useQRcode(bytes, { onEncoded })
    const seen: string[] = []
    const stop = watchSyncEffect(() => {
      try {
        seen.push(svg.value)
      } catch (error) {
        if (!(error instanceof RangeError)) throw error
        seen.push('invalid')
      }
    })
    Reflect.deleteProperty(bytes.value, 1)
    expect(() => svg.value).toThrow(RangeError)
    bytes.value[1] = 67
    stop()
    expect(seen).toEqual([renderSVG([65, 66]), 'invalid', renderSVG([65, 67])])
    expect(onEncoded).toHaveBeenCalledTimes(2)
  })

  it('reuses the matrix when only the appearance changes', () => {
    const text = ref('ticket')
    const variant = ref<SVGVariant>('rounded')
    const onEncoded = vi.fn<() => void>()

    const svg = useQRcode(() => text.value, { variant, onEncoded })

    expect(svg.value).toBe(renderSVG('ticket', { variant: 'rounded' }))

    variant.value = 'circle'

    expect(svg.value).toBe(renderSVG('ticket', { variant: 'circle' }))
    expect(onEncoded).toHaveBeenCalledTimes(1)

    text.value = 'updated'

    expect(svg.value).toBe(renderSVG('updated', { variant: 'circle' }))
    expect(onEncoded).toHaveBeenCalledTimes(2)
  })

  it('updates inline artwork without re-encoding and matches the standalone renderer', () => {
    const color = ref('green')
    const onEncoded = vi.fn<() => void>()
    const inset = { render: () => `<circle fill="${color.value}" r="1"/>` }
    const svg = useQRcode('Ticket', { inset, onEncoded })
    expect(svg.value).toContain('<circle fill="green"')
    color.value = 'navy'
    expect(svg.value).toBe(renderSVG('Ticket', { inset }))
    expect(onEncoded).toHaveBeenCalledOnce()
  })

  it('stays lazy and calls a reactive observer only once per matrix', () => {
    const count = ref(0)
    const text = ref('sample')
    const svg = useQRcode(text, { onEncoded: () => count.value++ })
    expect(count.value).toBe(0)
    expect(svg.value).toBe(renderSVG('sample'))
    text.value = 'next'
    expect(svg.value).toBe(renderSVG('next'))
    expect(svg.value).toBe(renderSVG('next'))
    expect(count.value).toBe(2)
  })

  it('inherits marker settings only when both values specify parts', () => {
    const app = createApp({})
    const defaults = ref<QRcodeOptions>({ variant: 'rounded', radius: 0.3 })
    app.use(installQRcode, {
      get options() {
        return defaults.value
      },
    })
    const options = { variant: { pixel: 'circle' }, radius: { pixel: 0.4 } } as const
    const svg = app.runWithContext(() => useQRcode(payload, options))

    expect(svg.value).toBe(renderSVG(payload, options))

    defaults.value = { variant: { marker: 'rounded', inner: 'circle' }, radius: 0.3 }
    expect(svg.value).toBe(
      renderSVG(payload, {
        variant: { pixel: 'circle', marker: 'rounded', inner: 'circle' },
        radius: { pixel: 0.4, marker: 0.5 },
      }),
    )

    defaults.value.radius = { marker: 0.3 }
    expect(svg.value).toBe(
      renderSVG(payload, {
        variant: { pixel: 'circle', marker: 'rounded', inner: 'circle' },
        radius: { pixel: 0.4, marker: 0.3 },
      }),
    )
  })

  it('uses the current observer on the next encoding without replaying the previous matrix', () => {
    const app = createApp({})
    const onEncoded = vi.fn<() => void>()
    const local = vi.fn<() => void>()
    app.use(installQRcode, { options: { onEncoded } })
    const text = ref('first')
    const options = ref<QRcodeOptions>({ onEncoded: local })
    const svg = app.runWithContext(() => useQRcode(text, options))

    expect(svg.value).toBe(renderSVG('first'))
    expect(local).toHaveBeenCalledOnce()
    options.value = {}
    expect(svg.value).toBe(renderSVG('first'))
    expect(onEncoded).not.toHaveBeenCalled()

    text.value = 'second'
    expect(svg.value).toBe(renderSVG('second'))
    expect(onEncoded).toHaveBeenCalledOnce()
    expect(local).toHaveBeenCalledOnce()
  })

  it('takes only appearance from a preset even with app defaults', () => {
    const app = createApp({})
    app.use(installQRcode, { options: { border: 5, variant: { marker: 'circle' } } })
    const onEncoded = vi.fn<() => void>()
    const template = { foreground: 'navy', border: 0, maxVersion: 1, onEncoded }
    const options = { template, variant: { pixel: 'dots' } } as const

    const svg = app.runWithContext(() => useQRcode(payload, options))

    expect(svg.value).toBe(
      renderSVG(payload, {
        border: 5,
        foreground: 'navy',
        variant: { pixel: 'dots', marker: 'circle' },
      }),
    )
    expect(onEncoded).not.toHaveBeenCalled()
  })

  it('unwraps reactive variant and radius parts without re-encoding', () => {
    const pixel = ref(0.3)
    const marker = ref<'circle' | 'default'>('circle')
    const onEncoded = vi.fn<() => void>()
    const svg = useQRcode(payload, {
      variant: Object.freeze({ pixel: 'dots', marker }),
      radius: shallowReactive({ pixel }),
      onEncoded,
    })
    expect(svg.value).toBe(renderSVG(payload, { variant: 'circle', radius: { pixel: 0.3 } }))

    pixel.value = 0
    marker.value = 'default'
    expect(svg.value).toBe(renderSVG(payload, { variant: 'dots', radius: { pixel: 0 } }))
    expect(onEncoded).toHaveBeenCalledOnce()
  })

  it('detects changes within a reactive byte array', () => {
    const bytes = ref([65, 66])
    const svg = useQRcode(bytes)
    expect(svg.value).toBe(renderSVG([65, 66]))
    bytes.value[1] = 67
    expect(svg.value).toBe(renderSVG([65, 67]))
  })

  it('unwraps option refs in shallow reactive objects and frozen presets', () => {
    const border = ref(4)
    const options = shallowReactive({ border })

    const live = useQRcode(payload, options)
    const frozen = useQRcode(payload, Object.freeze({ border }))

    expect(live.value).toBe(renderSVG(payload, { border: 4 }))

    border.value = 2

    expect(frozen.value).toBe(renderSVG(payload, { border: 2 }))

    options.border = ref(3)

    expect(live.value).toBe(renderSVG(payload, { border: 3 }))
  })
})

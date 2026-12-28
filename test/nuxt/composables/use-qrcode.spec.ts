import { describe, expect, it, vi } from 'vitest'
import { ref, shallowReactive } from 'vue'

import { useQRcode, type UseQRcodeOptions } from '../../../src/runtime/app/composables/use-qrcode'
import { renderSVG, type SVGVariant } from '../../../src/runtime/core'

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

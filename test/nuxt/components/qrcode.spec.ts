import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import QRcode from '../../../src/runtime/app/components/qrcode.vue'
import { defineTemplate, encode, renderSVG, SVG_VARIANTS } from '../../../src/runtime/core'

describe('QRcode component', () => {
  const value = 'https://github.com/sandros94/nuxt-qrcode'

  it('renders an SVG sized to its matrix with default colors', async () => {
    const side = encode(value).size

    const wrapper = await mountSuspended(QRcode, { props: { value } })
    const svg = wrapper.get('svg')

    expect(svg.attributes('xmlns')).toBe('http://www.w3.org/2000/svg')
    expect(svg.element.getAttribute('viewBox')).toBe(`0 0 ${side} ${side}`)
    expect(svg.get('rect').attributes('fill')).toBe('white')
    expect(svg.get('path').attributes('fill')).toBe('black')
  })

  it('fits the inset slot inside the same cutout as a reference and replaces the image', async () => {
    const props = {
      value: 'Ticket',
      minVersion: 3,
      inset: { image: '/logo.svg', modules: 5, padding: 0.5 },
    }
    const wrapper = await mountSuspended(QRcode, {
      props,
      slots: {
        inset: ({ size }) => h('circle', { cx: size / 2, cy: size / 2, r: size / 2 }),
      },
    })
    const icon = wrapper.get('svg svg')
    expect(icon.attributes()).toMatchObject({
      x: '16.5',
      y: '16.5',
      width: '4',
      height: '4',
      overflow: 'hidden',
    })
    expect(icon.get('circle').element.namespaceURI).toBe('http://www.w3.org/2000/svg')
    expect(icon.get('circle').attributes()).toMatchObject({ cx: '2', cy: '2', r: '2' })
    expect(wrapper.find('image').exists()).toBe(false)
    const reference = await mountSuspended(QRcode, { props })
    expect(reference.get('image').attributes('href')).toBe('/logo.svg')
    expect(wrapper.get('path').attributes('d')).toBe(reference.get('path').attributes('d'))
    await wrapper.setProps({ inset: { modules: 3 } })
    expect(wrapper.get('svg svg').attributes('width')).toBe('2.5')
    expect(wrapper.get('svg svg > circle').attributes('r')).toBe('1.25')
    expect(wrapper.emitted('encoded')).toHaveLength(1)
  })

  it('renders inline markup inside the template unless a Vue slot replaces it', async () => {
    const template = defineTemplate({
      inset: { render: ({ size }) => `<circle r="${size / 2}"/>` },
      render: ({ body }) => `<g transform="translate(1 0)">${body}</g>`,
    })
    const wrapper = await mountSuspended(QRcode, { props: { value: 'Hi', template } })
    expect(wrapper.get('g[transform] > svg > circle').attributes('r')).toBe('1.25')

    const slotted = await mountSuspended(QRcode, {
      props: {
        value: 'Hi',
        inset: {
          render: () => {
            throw new Error('The slot replaces this callback')
          },
        },
      },
      slots: { inset: () => h('circle', { r: 1 }) },
    })
    expect(slotted.get('svg svg > circle').attributes('r')).toBe('1')
  })

  it('applies custom dimensions and aspect ratio', async () => {
    const props = { value, width: 200, height: 200, preserveAspectRatio: 'xMidYMid meet' }

    const wrapper = await mountSuspended(QRcode, { props })
    const svg = wrapper.get('svg')

    expect(svg.attributes('width')).toBe('200')
    expect(svg.attributes('height')).toBe('200')
    expect(svg.element.getAttribute('preserveAspectRatio')).toBe(props.preserveAspectRatio)
  })

  it.each([false, true])('applies custom colors with invert set to %s', async (invert) => {
    const background = '#FFFFFF'
    const foreground = '#FF00FF'

    const wrapper = await mountSuspended(QRcode, {
      props: { value, background, foreground, invert },
    })

    expect(wrapper.get('rect').attributes('fill')).toBe(invert ? foreground : background)
    expect(wrapper.get('path').attributes('fill')).toBe(invert ? background : foreground)
  })

  it('does not take encoding settings from a structurally compatible template', async () => {
    const template = { foreground: 'navy', border: 0, maxVersion: 1 }
    const wrapper = await mountSuspended(QRcode, { props: { value, template } })

    expect(wrapper.emitted('encoded')).toEqual([[encode(value)]])
    expect(wrapper.get('path').attributes('fill')).toBe('navy')
  })

  it('renders the same template as core and preserves explicit false overrides', async () => {
    const template = defineTemplate({
      invert: true,
      render: ({ body }) => `<title>Ticket</title>${body}`,
    })
    const wrapper = await mountSuspended(QRcode, { props: { value, template } })

    for (const invert of [true, false]) {
      if (!invert) await wrapper.setProps({ invert })

      const parsed = new DOMParser().parseFromString(
        renderSVG(value, { template, invert }),
        'text/html',
      )

      expect(wrapper.get('svg').element.innerHTML).toBe(parsed.querySelector('svg')?.innerHTML)
    }
  })

  it('boosts by default and respects an explicit false prop', async () => {
    const ticket = 'Ticket 720'

    const wrapper = await mountSuspended(QRcode, { props: { value: ticket, ecc: 'L' } })

    expect(wrapper.emitted('encoded')?.[0]).toEqual([encode(ticket, { ecc: 'Q', boostEcc: false })])

    await wrapper.setProps({ boostEcc: false })

    expect(wrapper.emitted('encoded')?.[1]).toEqual([encode(ticket, { ecc: 'L', boostEcc: false })])
  })

  it('emits the matrix only when encoding changes', async () => {
    const wrapper = await mountSuspended(QRcode, { props: { value } })

    expect(wrapper.emitted('encoded')).toEqual([[encode(value)]])

    await wrapper.setProps({ foreground: '#142756', variant: 'dots' })

    expect(wrapper.html()).toContain('#142756')
    expect(wrapper.findAll('path')).toHaveLength(3)
    expect(wrapper.emitted('encoded')).toHaveLength(1)

    await wrapper.setProps({ border: 2 })

    expect(wrapper.emitted('encoded')).toEqual([[encode(value)], [encode(value, { border: 2 })]])
  })

  it('updates when the value changes', async () => {
    const wrapper = await mountSuspended(QRcode, { props: { value: 'hello' } })
    const initial = wrapper.html()

    await wrapper.setProps({ value: 'world' })

    expect(wrapper.html()).not.toBe(initial)
    expect(wrapper.emitted('encoded')?.[1]).toEqual([encode('world')])
  })

  it('passes additional attributes to the SVG', async () => {
    const wrapper = await mountSuspended(QRcode, {
      props: { value },
      attrs: { class: 'my-qrcode', id: 'test-qr' },
    })

    expect(wrapper.get('svg').classes()).toContain('my-qrcode')
    expect(wrapper.get('svg').attributes('id')).toBe('test-qr')
  })

  describe('variant rendering', () => {
    it.each(SVG_VARIANTS)('renders with variant "%s"', async (variant) => {
      const wrapper = await mountSuspended(QRcode, { props: { value, variant } })

      expect(wrapper.html()).toMatchSnapshot()
    })
  })
})

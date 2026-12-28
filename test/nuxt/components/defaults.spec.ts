import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { encode, renderSVG } from '../../../src/runtime/core'
import { QRcode, installQRcode, useQRcode } from '../../../src/runtime/vue'

describe('application defaults', () => {
  it('distinguishes an omitted inset, a blank cutout and an explicit opt-out', async () => {
    const props = { value: 'Ticket' }
    const wrapper = mount(QRcode, {
      props,
      global: { plugins: [[installQRcode, { options: { inset: { image: '/logo.svg' } } }]] },
    })
    expect(wrapper.get('image').attributes('href')).toBe('/logo.svg')
    const cutout = wrapper.get('path').attributes('d')
    await wrapper.setProps({ inset: {} })
    expect(wrapper.find('image').exists()).toBe(false)
    expect(wrapper.get('path').attributes('d')).toBe(cutout)
    await wrapper.setProps({ inset: false })
    expect(wrapper.get('path').attributes('d')).not.toBe(cutout)
    expect(wrapper.find('image').exists()).toBe(false)
    await wrapper.setProps({ inset: undefined })
    expect(wrapper.get('image').attributes('href')).toBe('/logo.svg')
    expect(wrapper.emitted('encoded')).toHaveLength(1)
    wrapper.unmount()
  })

  it('disables the slot and inherited inset on a reserved center during SSR', async () => {
    const slot = vi.fn<() => ReturnType<typeof h>>(() => h('circle'))
    const render = vi.fn<() => string>(() => '<circle/>')
    const options = { minVersion: 7, inset: false } as const
    const app = createSSRApp({
      render: () => h(QRcode, { value: 'Ticket', ...options }, { inset: slot }),
    })
    app.use(installQRcode, { options: { inset: { render } } })
    const expected = renderSVG('Ticket', { minVersion: 7 })
    expect(app.runWithContext(() => useQRcode('Ticket', options)).value).toBe(expected)
    expect(await renderToString(app)).toBe(expected)
    expect(slot).not.toHaveBeenCalled()
    expect(render).not.toHaveBeenCalled()
  })

  it('notifies once when a listener updates reactive state during SSR', async () => {
    const count = ref(0)
    const app = createSSRApp({
      render: () => h(QRcode, { value: 'sample', onEncoded: () => count.value++ }),
    })
    const onEncoded = vi.fn<() => void>()
    app.use(installQRcode, { options: { onEncoded } })
    expect(await renderToString(app)).toContain('<svg')
    expect(count.value).toBe(1)
    expect(onEncoded).toHaveBeenCalledOnce()
  })

  it('does not track reactive reads in encoded listeners as encoding inputs', async () => {
    const count = ref(0)
    const wrapper = mount(QRcode, {
      props: { value: 'sample', onEncoded: () => count.value++ },
    })
    await wrapper.setProps({ value: 'next' })
    await wrapper.setProps({ foreground: '#142756' })
    expect(count.value).toBe(2)
    expect(wrapper.emitted('encoded')).toHaveLength(2)
  })

  it('calls the application observer alongside encoded and allows a local template', async () => {
    const onEncoded = vi.fn<() => void>()
    const wrapper = mount(QRcode, {
      props: { value: 'sample' },
      global: {
        plugins: [[installQRcode, { options: { template: { foreground: '#123456' }, onEncoded } }]],
      },
    })
    expect(wrapper.get('path').attributes('fill')).toBe('#123456')
    expect(onEncoded).toHaveBeenCalledWith(encode('sample'))
    expect(wrapper.emitted('encoded')).toHaveLength(1)
    await wrapper.setProps({ template: { foreground: '#654321' } })
    expect(wrapper.get('path').attributes('fill')).toBe('#654321')
    expect(onEncoded).toHaveBeenCalledTimes(1)
    await wrapper.setProps({ value: 'next' })
    expect(onEncoded).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('encoded')).toHaveLength(2)
  })
})

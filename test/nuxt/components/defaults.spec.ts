import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { QRcode } from '../../../src/runtime/vue'

describe('application defaults', () => {
  it('notifies once when a listener updates reactive state during SSR', async () => {
    const count = ref(0)
    const app = createSSRApp({
      render: () => h(QRcode, { value: 'sample', onEncoded: () => count.value++ }),
    })
    expect(await renderToString(app)).toContain('<svg')
    expect(count.value).toBe(1)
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
})
